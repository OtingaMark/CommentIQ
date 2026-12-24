# Creator walkthrough

Run one founder rehearsal, then invite at least three independent adult professional creators or channel managers individually. Include someone who handles their own comments and someone who manages a channel for a team. Use the same synthetic batch and questions each time. Keep founder observations separate. Allow 15–20 minutes.

## Private setup

Use a machine with the [project dependencies](../README.md) installed. Start in the project root in two PowerShell terminals. These settings apply to the current shells. Use the ordinary production entry, never the Playwright fixture.

```powershell
Set-Location backend
$env:PYTHON_DOTENV_DISABLED='1'
$env:FRONTEND_ORIGIN='http://127.0.0.1:5173'
.\.venv\Scripts\python.exe -c "import os,uvicorn; os.environ.update(GEMINI_API_KEY='',YOUTUBE_API_KEY=''); uvicorn.run('app.main:app',host='127.0.0.1',port=8000,access_log=False)"
```

```powershell
Set-Location frontend
$env:VITE_API_URL='http://127.0.0.1:8000'
npm.cmd run build
if ($LASTEXITCODE -eq 0) { npm.cmd run preview -- --host 127.0.0.1 --port 5173 --strictPort }
```

Open [the local app](http://127.0.0.1:5173/) in a fresh private window. The address works only on that machine. Close the window between sessions and stop both servers with Ctrl+C afterwards. Never put a credential or a real comment batch into the walkthrough. Keep the facilitator notes off the shared screen.

## Invitation draft

> Do you review comments as part of your professional creator work? I’m looking for adults to try a 15-minute prototype with invented comments. There’s no account connection or upload. Some examples contain harsh language and you can skip them. I’d like to take anonymous written notes about what works and what gets in your way. Would you be interested?

## Read aloud

> We’re testing the tool. Please tell me what you expect as you go. You can skip a task or stop at any time. May I take anonymous notes? We won’t record the screen. Please use only the provided sample and keep processing local. Read the access statement and proceed yourself only if it applies to you.

If the participant declines, stop and discard any notes. Ask about their last upload and how they chose what to act on. Avoid channel names or actual comments. Give one prompt at a time. Let the participant drive. After a pause ask what they expected before offering help. Record each hint.

| Prompt | Observe without coaching |
|---|---|
| Before you start, where would the comments go now? What would change with the optional setting? | Can they identify the server, Google, full text including concealed originals, and one-use permission? Stop before any unintended submission. |
| Imagine this tutorial is yours. What deserves attention before the next upload? | Can they summarise the sample without reading every original? What do they think the counts mean? |
| Pick one claim. How would you decide whether to trust it? What might change your mind? | Can they find evidence, notice disagreement and distinguish sample observations from audience-wide claims? |
| Find something uncertain. Decide how much you want to read. Move away and return. | Did any wording appear unexpectedly? Was declining to reveal easy? Do they equate uncertainty with harm? |
| Choose a difficult issue and leave yourself a next step. Find it again. What happened outside this page? | Can they preserve useful feedback, locate the decision and explain its lifetime? Ask what they expect after refresh before trying it. |
| Think about your next upload. Which part of your current routine, if any, would this replace? What would stop you returning? | Record a concrete use or reason to decline. Ask permission for a later follow-up separately. |

## Facilitator checks after the unprompted tasks

The sample contains 12 comments. Two mention low volume while another describes a loud intro. Different playback contexts can explain the disagreement. One comment includes an insult and actionable criticism. The ambiguous reaction needs context. Do not require anyone to reveal the insult. A decision does not publish a reply, moderate a comment or prove audience satisfaction. Refresh clears it.

## Review after sessions

Copy the [blank record](SESSION_TEMPLATE.md) into the ignored walkthrough-notes folder for each session. Keep names, handles, recordings, private comments and contact information out of the records. The ignored folder is not encrypted. Restrict access and agree on a deletion date. Never commit completed records.

Report independent counts for each task by outcome, with skipped tasks separate. Record contradictory opinions and one-off concerns. Treat accidental disclosure, misunderstood external transfer or belief that a reply was published as reasons to pause and investigate immediately. If two independent participants hit the same obstacle, prioritise a focused fix and repeat that task. These are proposed triage rules for a small study. Return intent is distinct from observed reuse. At the next upload ask what they actually used and why.
