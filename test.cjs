// Runs the Code-node logic from workflow.json and webhook.json against
// sample.json and checks both paths agree on status and agent assignment.
const assert = require('node:assert/strict')
const sample = require('./sample.json')
// Expected status for each sample enquiry, in order.
const statuses = ["Accepted","Skipped","Review","Review","Accepted","Accepted","Accepted"]
// Walk the flow node by node, feeding each Code node's output
// into the next, and return the final items.
function execute(flow,body) {
  let items = [{json:{body}}]
  let node = flow.nodes[0]
  for (const expected of flow.nodes.slice(1)) {
    assert.equal(flow.connections[node.name].main[0][0].node, expected.name)
    node = expected
    items = Function('$input',node.parameters.jsCode)({all:()=>items,first:()=>items[0]})
  }
  return items.map(x=>x.json)
}
const webhook = require('./webhook.json')
const run = records=>execute(webhook,{records})
const output = run(sample.records)
// The webhook and manual entry points must produce identical
// output for the same sample records.
assert.deepEqual(output,execute(require('./workflow.json')))
assert.deepEqual(output.map(x=>x.status), statuses)
assert.throws(()=>run([]))
assert.throws(()=>run(Array(26).fill({})))
assert.throws(()=>run([{bad:{nested:true}}]))
assert.deepEqual(output.map(x=>x.agent),['Asha',null,null,null,'Dev','Riya','Noor'])
assert.equal(run([{email:'test@example.org',message:'help with API pricing'}])[0].team,'Support')
console.log('Passed manual and webhook node logic checks')
