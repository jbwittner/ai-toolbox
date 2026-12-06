# Postmortem: <service>, <YYYY-MM-DD>

Status: <draft or final>. Blameless: describe what happened and why, never who is at fault.

## Summary

<Two or three sentences: what broke, for whom, how long, how it was fixed.>

## Impact

- Users or services affected: <who>
- Duration: <start> to <end> (<duration>), detected at <time> by <alert, user report>
- Severity: <low, medium, high>

## Timeline

| Time | Event or action |
|---|---|
| <HH:MM> | <observation or action, with who ran it> |

## Root cause

<The cause, with the evidence that proves it (metric, log line, commit). Separate the trigger from the underlying weakness.>

## What went well, what did not

- Went well: <item>
- Did not: <item>

## Prevention items

| Action | Type (detect, prevent, mitigate) | Owner | Ticket |
|---|---|---|---|
| <action> | <type> | <owner> | <link or "to create"> |
