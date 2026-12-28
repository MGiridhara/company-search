# FileSure submission checklist

**Deadline from the task:** Thursday, 31 December 2026, 11:59 pm India time. The form allows only one submission.

## 1. Understand and verify the page

- Run `npm start`, visit http://localhost:8000 and run `npm test`.
- Explore the provided CSV and the search architecture in README.md.
- Try current name, former name, CIN, typo, near-twins, filters, empty and overly long input.
- Check responsive layout in your browser's device emulation and on your phone.
- If you find a problem, explain the observed issue in the chat, ask for a targeted fix, and check it again. Keep that entire conversation.

## 2. Export the actual AI conversations

- Use a trusted Markdown chat-export extension or editor export feature.
- Open each output and confirm your own messages are complete and unedited.
- Copy each original .md file to ai-chats/.
- In ChatGPT, use Share to create the real share link for each conversation. Do not use the private address-bar URL.
- Review your export for personal information before sharing. If a chat contains secrets, do not publish them; consult the recruiter before changing the required export.
- Include all conversations used for the project, not a fabricated transcript.

## 3. Publish the code and website

Follow the GitHub Pages directions in README.md. Confirm the repository is public and all project files, data, tests, and original Markdown chat exports appear on GitHub. Confirm the live page opens and searches in an incognito browser. If you use another static host, publish the repository root with no build step.

Example URLs (replace YOUR_USERNAME with your real username; these are not existing deployment links):
- Repository: https://github.com/YOUR_USERNAME/company-search
- Live: https://YOUR_USERNAME.github.io/company-search/

## 4. Record the video yourself

FileSure requires your screen, face and voice. Aim for five minutes (never exceed ten). This is a checklist, **not a video script**. Speak in your own words; do not read an AI-generated script.

- Show the live page and use a real example from the dataset.
- Trace input → normalization → match score → filters → displayed company.
- Explain why you chose client-side search for 600 records instead of a database/backend.
- Show how you checked a typo, former name, near-twin, or no-match behavior.
- Describe one real AI mistake you observed and how you checked and corrected it. If useful, examine the chat history and actual code/test improvements; do not claim a mistake or correction you did not observe or understand.
- Explain what you would change with more time or a much larger dataset.

Upload the recording to unlisted YouTube, Loom, or Google Drive with anyone-with-the-link viewing. Verify it in incognito with audio.

## 5. Submit once

Open https://careers.filesure.in/project/send and enter:
- **Live page:** deployed public URL.
- **GitHub repository:** public repository URL.
- **AI chats:** each actual public ChatGPT/Claude share URL on its own line, up to 10. The complete .md exports must also be in ai-chats/ of the public repository.
- **Video:** public/unlisted video viewing URL.
- **Anything we should know?:** optional; describe any actual limitation or extra context in your own words.

Tick both video confirmations only if they are true. Before pressing Send, reopen every URL without signing in and verify the video plays, repository files open, chat links are share links, and website search works. Send only when all requirements are satisfied.
