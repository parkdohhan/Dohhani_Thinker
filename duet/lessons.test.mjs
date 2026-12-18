import {test} from 'node:test';
import assert from 'node:assert/strict';
import {legacyEpisodes as episodes} from './curriculum.js';
import {lessons,orderedOptions,checkLessonAnswer,lessonProgress} from './lessons.js';
test('every episode has original lessons, examples and valid recall options',()=>{
  assert.equal(episodes.length,28);assert.equal(Object.keys(lessons).length,28);
  for(const e of episodes) {
    assert.ok(lessons[e.id].length>=3,e.id);
    lessons[e.id].forEach((c,i)=>{
      for(const key of ['title','term','body','example','question','why'])assert.ok(c[key].length>3,e.id+' '+key);
      assert.equal(new Set(c.options).size,2);
      assert.deepEqual([...orderedOptions(e.id,i,c)].sort(),[...c.options].sort());
      assert.ok(checkLessonAnswer(e.id,i,c.options[0]));
      assert.equal(checkLessonAnswer(e.id,i,c.options[1]),false);
    });
  }
});
test('progress counts unique valid passes and preserves previous state',()=>{
 const id='M01',total=lessons[id].length;
 assert.deepEqual(lessonProgress(id),{total,count:0,complete:false,first:0});
 assert.equal(lessonProgress(id,{passed:[0,0,2,99]}).count,2);
 assert.equal(lessonProgress(id,{passed:[0,0,2,99]}).first,1);
 assert.equal(lessonProgress(id,JSON.parse(JSON.stringify({passed:[0,1,2,3,4]}))).complete,true);
});
