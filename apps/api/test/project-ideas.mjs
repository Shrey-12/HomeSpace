// Run from apps/api after building: node --experimental-test-module-mocks --test test/project-ideas.mjs
import { mock, test } from 'node:test'
import assert from 'node:assert/strict'
import { connectDatabase, assets, users, projectMemberships, projectShares } from '@homespace/database'
import { eq, sql } from 'drizzle-orm'
import { config } from '../dist/config.js'

test('ideas, assignments and share links stay inside one project', async () => {
  const { db, pool } = connectDatabase(config.databaseUrl)
  const rollback = new Error('test rollback')
  try {
    await db.transaction(async tx => {
      const [owner, other] = await tx.insert(users).values([{},{}]).returning()
      let actor = owner
      mock.module('../dist/auth.js', {namedExports: {
        createAuthenticator: () => async req => {req.principal = {userId:actor.id}}
      }})
      const { createApp } = await import('../dist/app.js')
      const app = createApp({config, db:tx, storage:{}})
      async function call(url, payload, expected=200) {
        const res = await app.inject({method:payload?'POST':'GET',url,payload})
        assert.equal(res.statusCode,expected,res.body)
        return res.json()
      }
      try {
        const make = async name => (await call('/projects',{name},201)).project.id
        const a = await make('House A'), b = await make('House B')
        const path = id => '/projects/'+id+'/ideas'
        const share = id => '/projects/'+id+'/share'
        const save = async id => (await call(path(id),{entries:[{title:id,url:'https://example.org/sofa'}]})).added[0]
        const one=await save(a), two=await save(b)
        for(const idea of [one,two]) await call(path(idea.projectId)+'/assign',{ideaId:idea.id,item:'Sofa'})
        await call(path(a)+'/assign',{ideaId:two.id,item:'Bed'},404)
        await call(path(a),{entries:[{projectId:b,title:'Bad',url:'https://example.org'}]},400)
        assert.deepEqual((await call(path(b))).ideas.map(i=>[i.id,i.item]),[[two.id,'Sofa']])
        const dashboard = await call("/projects")
        assert.deepEqual(dashboard.projects.map(p => [p.ideaCount, p.fileCount]), [[1,0],[1,0]])
        const first=await call(share(a),{days:7})
        const check=async link=>assert.deepEqual((await call('/shared',link)).ideas.map(i=>i.id),[one.id])
        await check(first)
        await call('/shared',{...first,projectId:b},400)
        actor=other
        await check(first)
        await call(path(a),undefined,404)
        await tx.insert(projectMemberships).values({projectId:a,userId:actor.id,role:'viewer'})
        await call(path(a),{entries:[]},403)
        await call(path(a)+'/delete',{ideaId:one.id},403)
        await call(share(a),{days:7},403)
        actor=owner
        const {added}=await call(path(a),{entries:[
          {kind:'note',title:'Keep the walnut'},
          {kind:'swatch',title:'Sage',color:'#97a783'}
        ]})
        const [note,swatch]=added
        await call(path(a)+'/edit',{ideaId:two.id,title:'Cross-project'},404)
        await call(path(a)+'/edit',{ideaId:note.id,title:'Keep the oak'})
        await call(path(a)+'/order',{ids:[note.id,two.id]},409)
        const ids=[swatch.id,one.id,note.id]
        await call(path(a)+'/order',{ids})
        const board=await call('/shared',first)
        assert.deepEqual(board.ideas.map(i=>i.id),ids)
        assert.equal(board.ideas[0].color,'#97a783')
        assert.equal(board.ideas[2].title,'Keep the oak')
        assert.deepEqual((await call(path(b))).ideas.map(i=>i.id),[two.id])
        const second=await call(share(a),{days:30})
        await call('/shared',first,404)
        assert.deepEqual((await call("/shared",second)).ideas.map(i=>i.id),ids)
        await call(path(a)+'/delete',{ideaId:two.id},404)
        assert.deepEqual(await call(path(a)+'/delete',{ideaId:one.id}),{deleted:one.id})
        await call(path(a)+'/delete',{ideaId:one.id},404)
        for (const result of [await call(path(a)), await call('/shared',second)]) {
          assert.deepEqual(result.ideas.map(i=>i.id),[swatch.id,note.id])
        }
        assert.equal((await call(path(b))).ideas[0].id,two.id)
        await call(share(a),{days:0})
        await call('/shared',second,404)
        const third=await call(share(a),{days:7})
        await tx.update(projectShares).set({expiresAt:new Date(0)}).where(eq(projectShares.projectId,a))
        await call('/shared',third,404)
        const upload = async projectId => (await tx.insert(assets).values({
          projectId, uploadedBy:owner.id, fileName:'same.png', contentType:'image/png',
          expectedSizeBytes:100, storageKey:crypto.randomUUID(), status:'available'
        }).returning())[0]
        const file = await upload(a), sibling = await upload(a), outside = await upload(b)
        const deleteFile = '/projects/'+a+'/assets/delete'
        const deleteProject = '/projects/'+a+'/delete'
        actor=other
        await call(deleteProject,{},403)
        await call(deleteFile,{assetId:file.id},403)
        await tx.update(projectMemberships).set({role:'editor'}).where(eq(projectMemberships.userId,other.id))
        await call(deleteProject,{},403)
        await call(deleteFile,{assetId:outside.id},404)
        assert.equal((await call(deleteFile,{assetId:file.id})).deleted,file.id)
        assert.deepEqual((await call('/projects/'+a+'/assets')).assets.map(row=>row.id),[sibling.id])
        actor=owner
        const current=await call(share(a),{days:7})
        assert.equal((await call(deleteProject,{})).deleted,a)
        await call('/shared',current,404)
        await call(path(a),undefined,404)
        assert.equal((await call('/projects/'+b+'/assets')).assets[0].id,outside.id)
        const queue=await tx.execute(sql`SELECT storage_key FROM file_cleanup
          WHERE storage_key IN (${file.storageKey},${sibling.storageKey},${outside.storageKey})`)
        assert.deepEqual(queue.rows.map(row=>row.storage_key).sort(),[file.storageKey,sibling.storageKey].sort())
      } finally {await app.close()}
      throw rollback
    })
  } catch(e) {if(e!==rollback)throw e} finally {await pool.end()}
})
