Phase 4 is approved and a restore has been rehearsed. Build phase 5: import from Excel.

The original sheet is in private/, which git ignores. Confirm that it is ignored before you open anything there.

1. Describe the structure of the sheet and every row you cannot interpret. Do not guess. Give me the list.
2. Write an import script with a dry run that reports counts per day and resource, unknown rows, overlaps and times that are not on a full or half hour.
3. Import into salon-test first. I compare it with the sheet.
4. Import into salon-live only after I say so, and only after a fresh backup.

Use invented rows in tests, never real ones. Stop after the test import.
