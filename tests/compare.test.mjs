import test from 'node:test';
import assert from 'node:assert/strict';
import {compare,select} from '../web/compare/match.mjs';
const row={province:'Nova Scotia',property:'02717',title:'A different name'};
test('exact province and number preserve all parcels and listings, including leading zeros',()=>{
 const groups=compare([row,row,{...row,property:'2717'}],[
  {...row,id:'bank-a',title:'Café Park'}, {...row,id:'sale-a'},
  {...row,id:'bank-b',province:'British Columbia'},
  {...row,id:'bank-c',province:'Ontario'}, {...row,id:'ns-provincial'},
  {...row,id:'sale-empty',property:''}
 ]);
 assert.equal(groups.length,3);
 const [shared]=select(groups,{scope:'both',q:'cafe different'});
 assert.equal(shared.parcels.length,2);
 assert.equal(shared.listings.length,2);
 assert.equal(select(groups,{scope:'listing'})[0].region,'BC');
 assert.equal(select(groups,{scope:'directory'})[0].property,'2717');
 assert.equal(select(groups,{property:'02717',region:'NS'}).length,1);
 assert.equal(select(groups,{property:'0271'}).length,0);
});
