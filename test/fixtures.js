module.exports = [
 { key: "DEMO-1", fields: { issuetype:{name:"Bug"}, summary:"Login button does nothing",
   description:"Clicking login does nothing.", issuelinks:[] },
   expect:{ ready:false, failIds:["description","repro","expected","env","assignee_or_estimate"] } },
 { key: "DEMO-2", fields: { issuetype:{name:"Story"}, summary:"Export report as CSV",
   description:"As an analyst I want to export the monthly report as CSV. This depends on DEMO-9 for the new report API. Out of scope: PDF export. Acceptance criteria:\n- [ ] CSV has all columns\n- [ ] File downloads in under 5s",
   issuelinks:[], assignee:{displayName:"Sam"} },
   expect:{ ready:false, failIds:["dependency"] } },
 { key: "DEMO-3", fields: { issuetype:{name:"Bug"}, summary:"Checkout total wrong with coupon",
   description:"Steps to reproduce:\n1. Add item\n2. Apply coupon SAVE10\nExpected: 10% off. Actual: 100% off. Chrome 126 on macOS, app version 4.2.",
   issuelinks:[], assignee:{displayName:"Lee"} },
   expect:{ ready:true, failIds:[] } },
];
