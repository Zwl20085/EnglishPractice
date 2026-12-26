# English Practice

Practise a real conversation one turn at a time. Speak hands-free in a browser, or use the optional manual player with ChatGPT.

## Hands-free conversation on Windows

Install Python (tested with 3.14), an English Windows desktop voice and Codex CLI (tested with 0.179.0). Sign in with codex login. Run these commands from the project folder in PowerShell once.

    python -m venv .venv
    .\.venv\Scripts\python -m pip install -r requirements.txt
    .\.venv\Scripts\python install_voices.py

Double-click Start-Practice.cmd and keep its terminal open. Visit http://127.0.0.1:8765/ in Edge. Choose a scene, press Start conversation and allow the microphone. Wait for Listening, speak, then pause for 1.6 seconds. The first transcription downloads the base.en model if needed. Allow several seconds for each response. Keep the tab visible. Stop, Replay and Slower end hands-free mode. Press Start conversation to resume. Close the terminal to stop the server.

Audio goes to the local Python server and is transcribed in memory with faster-whisper. Six local British and American voices use [Kokoro ONNX](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0). The installer downloads about 121 MB. Windows speech is the fallback. Choose GPT-6 Luna or GPT-6.3 Astra, both at low reasoning effort. The last 20 dialogue entries and scene instructions are sent as text to a new ephemeral read-only Codex CLI run each turn using your account and usage allowance. It does not control a desktop chat. Avoid sensitive information. Stop releases the microphone but an already submitted request may finish. Keep this server on loopback only.

## Conversation review

Try a project meeting, an after-work conversation, or a discussion with a fictional mechanical engineering professor, power electronics professor or head of school. A clear farewell can trigger review automatically. You can also say “end practice” or click **End & review**. **Stop** pauses without scoring.

The review sends up to 100 recent transcript entries to Astra. Clarity, grammar, vocabulary and interaction each contribute 25 points. These are coaching estimates. Check quoted words against what you actually said, since transcription errors can affect the result. Audio delivery and pronunciation are excluded. Changing scenes, refreshing or selecting New session clears the notes.

## Optional manual mode


Paste this into ChatGPT and speak your answer. Use voice mode if available or dictate into the message box.

> You're my server at a London restaurant. Start by asking whether I have any food allergies. Wait for my answer. Respond naturally in one or two sentences at a time. Ask only one question per turn. If I look confused, explain in everyday English and let me try again. Save corrections until I say “feedback”. Then suggest one useful change based on my words and let me retry.

Stuck? Try “Sorry, what do you mean by allergies?” You can ask for clarification without leaving the scene.

## Listen and switch scenes

1. [Download the project](https://github.com/Zwl20085/EnglishPractice/archive/refs/heads/main.zip), extract it and open **index.html** in a browser.
2. Choose a scene. Copy its prompt to ChatGPT. If copying fails, select the displayed prompt manually.
3. Press **Listen** before revealing the opening line. Try **Slower** if you missed a word. Answer in ChatGPT.
4. For text replies, open **Show or replace the line**, paste the next reply and listen again. Changing scenes resets the line.

Try a seminar, a coffee break, a restaurant, a train station, a shop, an airport, a conference or a group chat. Say “pause” for help with a phrase or joke, “resume” to continue and “feedback” for a retry.

The player lists English voices reported by your browser. Look for en-GB or en-US. A Tokyo scene changes the situation only. Japanese-accented English requires a suitable English voice and is not bundled. The player cannot change ChatGPT's own voice.

The manual page has no account, microphone access, analytics or automatic chat connection. Your browser may send text to an online speech service. Use fictional details. A transcript alone cannot establish how you pronounced a word.

## Help improve the next round

Try the same scene twice. Which phrase caught you out? Did slowing down help? What would someone actually say where you live? Share a fictional example in an issue and leave personal recordings and private chat history out.

To add a scene, append a title, learner goal and opening line to the scenes array in index.html. Check that the copied prompt and playback start with the same line.

