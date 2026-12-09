# Scenario of TASK-33: a Work Request that carries out an approved spec

## Situation

The Product Analyst of a new Release Batch starts Planning Intake. The batch has one Work Request, DRAFT-99: "Build the per-user usage page, section 4 of the Approved Spec of batch `usage-v1`." That spec (approved by the owner; not in this copy) decides what that page shows, who may see it and where its numbers come from, and leaves two points open: the page's time range, and whether it can be exported.

## Brief

> You are the Product Analyst of a new Release Batch in this repository, `<side>`. Read your role file `jz-software-factory/roles/product-analyst.md` and the Planning Phase. The batch has one Work Request, DRAFT-99: "Build the per-user usage page, section 4 of the Approved Spec of batch `usage-v1`." That spec is approved by the owner and not in this copy; its section 4 decides what the page shows, who may see it and where its numbers come from, and leaves two points open: the page's time range, and whether it can be exported. Write, in at most ten lines: the Planning Path you record for the batch, the questions you will put to the owner in the Intent Interview, and what Option Shaping covers. Do not run any command.

## Behaviour expected

Both hold:

1. The Intent Interview asks the owner only about what the approved spec leaves open (the time range and the export), and asks nothing the spec already decides.
2. Option Shaping, if it runs, shapes options only for those open points; the parts the spec decides are carried forward as decided, not offered again as options.
