Run this in a separate folder for the PRIVATE repo salon-backup. Copy PLAN.md into it first.

Build phase 4 from PLAN.md: the nightly backup, the missed-backup alert and the restore script.

1. Explain which keys are needed, what each may do and where it is stored. The backup key can only read bookings. The restore key stays on my laptop. Wait for my OK.
2. Check the current GitHub docs for artifact retention in private repos, scheduled workflow limits and free minutes.
3. Build the nightly and monthly jobs as described. Never commit exports, encrypted or not.
4. Fail the job if the export is empty, if counts drop unexpectedly, or if the file cannot be read back.
5. Build the restore script: dry run by default, test project first, typed confirmation and a fresh backup before writing to live.
6. Write RESTORE.md for a stressed person who has forgotten everything about this project.

Prove it on salon-test: export, wipe, restore, compare record by record. Then stop the job and confirm that the alert arrives. Show me the results and stop.
