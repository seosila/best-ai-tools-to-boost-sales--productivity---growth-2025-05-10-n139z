const assert=require('node:assert/strict');
const {qualifyOutbound}=require('./commercial-html.cjs');
const fixtures=[
 ['<a href="https://vendor.example/path">Vendor</a>','<a href="https://vendor.example/path" rel="nofollow">Vendor</a>'],
 ["<a REL='noopener sponsored DOFOLLOW' href='//vendor.example/path'>Paid</a>","<a rel=\"noopener sponsored nofollow\" href='//vendor.example/path'>Paid</a>"],
 ['<a href=https://vendor.example/path/>Unquoted</a>','<a href=https://vendor.example/path/ rel="nofollow">Unquoted</a>'],
 ['<area href="https://vendor.example/" />','<area href="https://vendor.example/"  rel="nofollow"/>'],
 ['<a href="https&#58;//vendor.example/" title="x > y">Entity</a>','<a href="https&#58;//vendor.example/" title="x > y" rel="nofollow">Entity</a>'],
 ['<a href="HTTPS://SELLBETTERAI.COM/de/">Internal</a>','<a href="HTTPS://SELLBETTERAI.COM/de/">Internal</a>'],
 ['<a href="//www.sellbetterai.com/de/">Internal</a>','<a href="//www.sellbetterai.com/de/">Internal</a>'],
 ['<a href="mailto:test@example.com">Email</a>','<a href="mailto:test@example.com">Email</a>'],
 ['<a href="/blog/" data-href="https://vendor.example/">Internal</a>','<a href="/blog/" data-href="https://vendor.example/">Internal</a>'],
 ['<script>let s=\'<a href="https://vendor.example/">fake</a>\'</script>','<script>let s=\'<a href="https://vendor.example/">fake</a>\'</script>'],
 ['<!-- <a href="https://vendor.example/">fake</a> -->','<!-- <a href="https://vendor.example/">fake</a> -->'],
 ['<a href="https://vendor.example/" rel="ugc noreferrer nofollow">Already</a>','<a href="https://vendor.example/" rel="ugc noreferrer nofollow">Already</a>']
];
for(const [input,expected] of fixtures){const result=qualifyOutbound(input);assert.equal(result,expected,input);assert.equal(qualifyOutbound(result),result,'idempotence');}
console.log('Outbound link fixtures passed: '+fixtures.length);
