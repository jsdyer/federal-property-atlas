import test from 'node:test';
import assert from 'node:assert/strict';
import {folded,quote,knownSum,selectRows} from '../web/model.mjs';
test('Filtering combines accent-insensitive search with structured values',()=>{
 const r={kind:'Office',status:'Owned',owner:'Agency',search:folded('Étage Halifax')};
 assert.deepEqual(selectRows([r],'etage HAL','Office','','Agency',()=>true),[r]);
 assert.deepEqual(selectRows([r],'etage','','Leased','',()=>true),[]);
});
test('Blank figures and zeroes remain distinct',()=>{assert.equal(knownSum([null]),null);assert.equal(knownSum([null,0]),0);assert.equal(quote('a"b'),'"a""b"')});

import {siteLink} from '../web/project.mjs';
test('property links preserve the full site ID and use the inventory region',()=>{
 const regions={'00012835':'MB','04014001':null};
 assert.equal(siteLink('00012835','NU',regions).url,'https://coolcode.ca/toxic-ground/?region=MB&id=00012835#detail');
 assert.equal(siteLink('00012835','MB',regions).url,'https://coolcode.ca/toxic-ground/?region=MB&id=00012835#detail');
 assert.equal(siteLink('00000001','BC',regions).url,'https://coolcode.ca/toxic-ground/?region=BC&id=00000001#detail');
 assert.equal(siteLink('04014001','NB',regions).url,'https://coolcode.ca/contaminatedplaces/?site=04014001#details');
});

test('quoted names distinguish Shannon Park from parking at Shannon Hill',()=>{
 const parking={search:folded('BIO Overnight Parking Lot and Shannon Hill MCTS Centre')};
 const name={search:folded('Shannon Park - Block 7')};
 const unrelated={search:folded('Shannon\nPark')};
 const rows=[parking,name,unrelated];
 const search=q=>selectRows(rows,q,'','','',()=>true);
 assert.deepEqual(search('Shannon Park'),rows);
 assert.deepEqual(search('"Shannon Park"'),[name]);
 assert.deepEqual(search('"SHANNÓN   PARK"'),[name]);
 assert.deepEqual(search('"Shannon Par"'),[]);
 assert.deepEqual(search('"Park"'),[name,unrelated]);
});
