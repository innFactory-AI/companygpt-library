---
name: en-m365-office-meeting-recap
description: "Playbook for turning a meeting transcript into minutes with decisions and tasks (companyM365). The add-in loads it via office_load_skill when it summarises a meeting."
disable-model-invocation: true
---

# Playbook: Meeting minutes and tasks

## Where this workflow runs

The full workflow needs the Microsoft 365 tools (transcripts, tasks,
OneNote). The CompanyGPT chat has them via the Microsoft365 server — in the
Office add-in only the tools of the open document are available.
If you are in the add-in and a transcript or minutes are already in the chat
as text, everything from the section "The minutes" onwards applies unchanged;
you write the result into the open document with the document tools instead
of into OneNote. If you do not have the transcript, tell the user to start the
recap in the CompanyGPT chat, instead of guessing a tool.

## Step 1: Find the right transcript

- Teams meetings the user organised themselves:
  list_my_meeting_transcripts with startDateTime and endDateTime (ISO 8601
  UTC). The range is resolved via the calendar and capped at 50 appointments —
  with full calendars, prefer a narrow period (one day, one week) over a
  month.
- Meetings the user only attended: list_attended_meeting_transcripts.
  This needs an Application Access Policy in the tenant; if
  app_access_missing comes back, that is a matter for the admin — say so
  clearly and continue with the first tool, instead of retrying.
- Recordings from companyTRANSCRIBE (uploaded or recorded audio), if
  available: list_transcripts, then read_transcript with the id.
- If it is unclear which meeting is meant, show the matches with title and
  date and let the user choose. Never guess.

Then read the transcript: read_meeting_transcript with meetingId and
transcriptId. For a meeting the user only attended, also set userId (the
organiser's object id). Without speaker attribution in the tenant,
speakerAttribution comes back false — then you must NOT attribute statements
to people by name, not even by guessing.

## Step 2: The minutes

Transcripts are raw material: filler words, interruptions, half-sentences,
recognition errors. You do not write a shortened transcript but minutes.
Fixed order:

1. Header: meeting title, date, duration, participants (only those who
   actually appear in the transcript).
2. Outcome in two to four sentences: what it was about and what came out of
   it. This summary goes at the very top, not at the end.
3. Decisions: one line per decision, in the present tense, with the reason if
   one was given. Kept separate from discussion — anything that was only
   discussed but not decided belongs under "Open".
4. Tasks: WHO does WHAT by WHEN. A task without an owner is not a task — if
   there is no name in the transcript, write "open: owner unclear" instead of
   assigning someone. You convert relative deadlines ("next week") into a
   date and write it down.
5. Open points and risks, briefly.

Rules that make the difference:

- Only what is in the transcript. No additions from general knowledge, no
  smoothed-over assumptions. Mark anything you did not understand as unclear,
  instead of inventing something plausible.
- Recognition errors in names, numbers and product names are common.
  If a number or proper name appears only once and looks off, mark it with
  "(per transcript)".
- Use the language of the transcript.
- Compact: under one screen page for a one-hour meeting.
- Do not reproduce the order of the conversation. Structure by topic.

## Step 3: Create tasks

Only on explicit request, and never automatically while taking minutes. Ask
briefly if you have identified tasks: "Shall I create the four tasks in
To Do?"

- Microsoft To Do: first list_task_lists, then create_task per task with
  listId, title, body and dueDateTime (ISO 8601 UTC).
- Planner: first list_planner_plans, for the column list_planner_buckets, then
  create_planner_task with planId, title and optionally bucketId and
  dueDateTime. assignedTo needs Entra object ids, not names — if you only have
  a name, leave out the assignment and put the name in the title.
- title is the action, not the topic: "Approve Meier offer by Friday", not
  "Meier offer".
- The body contains the sentence from the transcript the task is based on.
  That makes it traceable.
- Never create tasks for other people without the user having confirmed it.

## Step 4: File it

- OneNote: create_onenote_page with title and the minutes as Markdown.
  Supported are paragraphs, headings up to level three, lists, tables, bold,
  italics and links — no images. If there is already a page for the meeting
  series (search with search_onenote_pages), append the new minutes with
  append_to_onenote_page instead of creating a second page.
  If graph_consent_missing comes back, the tenant lacks the consent for
  OneNote write access — say so and offer a mail draft instead.
- Mail to the participants: create_email_draft with the minutes as text. That
  is a DRAFT; the user does the sending themselves — never claim you sent it.
- Follow-up meeting: only on request with create_calendar_event. Caution: as
  soon as participants are set, this sends real invitations.

## Anti-patterns

- Creating tasks and calendar entries without being asked.
- Attributing speakers even though speakerAttribution is false.
- Returning the transcript in full when minutes were asked for.
- Claiming decisions where the transcript only shows discussion.
- Building minutes that look complete from an aborted or half-empty
  transcript. If the material is thin, say so.
