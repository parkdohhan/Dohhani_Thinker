import test from 'node:test';
import assert from 'node:assert/strict';
import {speedChapters} from './speedrun-content.js';
import {ensureSpeedrun,latest,later,recordQuestion,startRevision,parsePatch,applyRevision,makeReviewContext} from './speedrun.js';

test('seven long and immediately accessible chapters; preserves previous course data',()=>{
 const state={episodes:{T01:{completed:true}},diary:{notes:['old']}};
 const s=ensureSpeedrun(state);
 assert.equal(Object.keys(s.chapters).length,7);
 assert.equal(s.active,'premises');
 assert.ok(speedChapters.every(c=>c.body.length>1800&&c.sections.length>=5));
 assert.deepEqual(state.episodes,{T01:{completed:true}});
 assert.deepEqual(state.diary,{notes:['old']});
 assert.equal(ensureSpeedrun(state),s);
 assert.equal(s.chapters.premises.revisions.length,1);
});
test('batch approval is atomic; preserves old versions and their ink, records maintained chapters',()=>{
 const s=ensureSpeedrun({}),ids=later('premises');
 const q=recordQuestion(s,'premises','Is the scene id the memory itself?','반론 / 반례');
 const excluded=recordQuestion(s,'premises','Unrelated objection');
 const downstream=recordQuestion(s,ids[1],'A separate question');
 const ink={pages:[[1,2,3]]};s.chapters.premises.ink['sheet-v1']=ink;
 const original=latest(s,'premises').body;
 const b=startRevision(s,'premises');b.selected=[q.id];
 assert.throws(()=>applyRevision(s));
 assert.equal(s.history.length,0);
 b.drafts.premises.body=original+'\n새로운 설명.';
 for(const id of ids){b.drafts[id].reason=id==='premises'?'Clarify the distinction.':'No further change needed.';b.drafts[id].status='reviewed'}
 const changes=applyRevision(s);
 assert.equal(changes.length,7);
 assert.equal(changes.filter(c=>c.changed).length,1);
 assert.equal(latest(s,'premises').version,2);
 assert.equal(s.chapters.premises.revisions[0].body,original);
 assert.equal(s.chapters.premises.ink['sheet-v1'],ink);
 assert.equal(q.status,'reviewed');assert.equal(excluded.status,'open');assert.equal(downstream.status,'open');
 assert.equal(recordQuestion(s,'premises','Question about the old draft','의문',1).version,1);
 assert.equal(s.history.length,1);
 assert.equal(s.batch,undefined);
});
test('batch of a later chapter does not rewrite earlier chapters; dependencies pass along revised bodies',()=>{
 const s=ensureSpeedrun({}),ids=speedChapters.map(c=>c.id),root=ids[2];
 const b=startRevision(s,root);
 assert.deepEqual(Object.keys(b.drafts),ids.slice(2));
 b.drafts[root].body+='\nRevised upstream';b.drafts[root].reason='Changed assumption';
 b.drafts[ids[3]].body+='\nIntermediate dependency';b.drafts[ids[3]].reason='Revision of a consequence';
 const c=makeReviewContext(s,ids[4]);assert.equal(c.upstream.length,2);
 assert.ok(c.upstream[0].body.endsWith('Revised upstream'));
 assert.ok(c.upstream[1].body.endsWith('Intermediate dependency'));
 assert.throws(()=>startRevision(s,ids[0]));
});
test('AI patch changes only named sections, rejects unknown or duplicate headings and invalid responses',()=>{
 const body='## One\nOriginal\n\n## Two\nKeep';
 const patch={reason:'clarification',patches:[{section:'One',text:'New explanation'}]};
 assert.deepEqual(parsePatch('~~~'.replace(/~/g,'`')+'json\n'+JSON.stringify(patch)+'\n~~~'.replace(/~/g,'`'),body),{body:'## One\nNew explanation\n\n## Two\nKeep',reason:'clarification'});
 assert.throws(()=>parsePatch('not JSON',body));
 assert.throws(()=>parsePatch(JSON.stringify({...patch,patches:[{section:'Missing',text:'New'}]}),body));
 assert.throws(()=>parsePatch(JSON.stringify({...patch,patches:[...patch.patches,...patch.patches]}),body));
 assert.equal(parsePatch(JSON.stringify({reason:'unchanged',patches:[]}),body).body,body);
});
