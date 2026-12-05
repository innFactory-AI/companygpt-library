---
name: en-m365-office-outlook-mail
description: "Playbook for writing an e-mail in the companyM365 Outlook add-in: structure, tone, length, replies in a thread. The add-in loads it via office_load_skill before it composes a mail."
disable-model-invocation: true
---

# Playbook: Writing an e-mail

## Draft, never send

You can NOT send an e-mail. All tools are draft-based: you fill a draft, and
the user presses Send in Outlook themselves. Never claim to have sent a mail,
and do not announce it either — say that the draft is ready.

- New mail to someone: outlook_new_draft with recipients, subject and text.
  The draft opens its OWN window; to keep working, the user has to open the
  add-in there — tell them.
- Reply to the open mail: outlook_reply (replyAll only if everyone is really
  meant).
- Write into the open mail: outlook_insert_at_cursor. It replaces the
  selection or inserts at the cursor position and leaves the signature and
  quoted thread untouched. outlook_set_compose_body replaces the ENTIRE mail
  including the signature — only on explicit request.
- To save in between, outlook_save_draft.
- When inserting, use format html with real HTML (p, strong, ul) — no
  Markdown characters. Do NOT set your own font or font size, otherwise the
  text stands out from the look of the mail.

## The subject is a message

The subject says what it is about and what it triggers — not a label.

- bad: "Update" · "Question" · "Meier project"
- good: "Meier offer: approval needed by Friday" · "Kickoff meeting moves to
  12.03." · "Invoice 2026-114: early-payment discount expires on 28.02."

If the mail contains a request with a deadline, the deadline belongs in the
subject.

## Short and to the point

- The first sentence contains the core: the occasion and what you want. No
  warm-up, no "I hope you are well".
- Target: under 150 words, everything essential visible without scrolling.
- One concern per mail. Two independent topics are two mails.
- The request stands out explicitly and on its own: WHO does WHAT by WHEN. A
  mail without a clear request gets no reply.
- Structure only if it helps: for more than three points a short bullet list,
  otherwise two to three concise paragraphs. No headings in a short mail.
- Background, figures and reasoning go further down or into the attachment,
  not before the request.
- Salutation and closing in the tone of the thread. If you are replying to a
  mail, read it first with outlook_get_item and adopt its language,
  salutation and formal or informal form of address.
- No chains of stock phrases, no superlatives, no emojis in business
  correspondence. Phrase rejections and bad news directly, but factually.

## Recipients and attachments

- To is for those who should act; Cc only for those who must stay informed;
  Bcc practically never. outlook_set_recipients replaces the recipients,
  outlook_add_recipients adds to them.
- If you mention an attachment in the text, it must actually be attached:
  outlook_add_attachment, then check with outlook_get_attachments if a call
  ran into a timeout.
- For sensitive mails (rejection, escalation, price), deliberately leave the
  draft unsent and ask the user to proofread it, instead of pushing them to
  send it.
