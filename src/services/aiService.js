const fetch = require("node-fetch")

const https = require("https")

const GEMINI_API_KEY = process.env.GEMINI_API_KEY

const callGemini = (prompt) => {
    return new Promise((resolve, reject) => {
        const bodyObj = {
            contents: [{
                parts: [{ text: prompt }]
            }],
            generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 1500
            }
        }

        const body = JSON.stringify(bodyObj)
        const bodyBuffer = Buffer.from(body, "utf8")

        const options = {
            hostname: "generativelanguage.googleapis.com",
            path: `/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
            method: "POST",
            headers: {
                "Content-Type": "application/json; charset=utf-8",
                "Content-Length": bodyBuffer.length
            }
        }

        console.log("Gemini API key exists:", !!GEMINI_API_KEY)
        console.log("Request path:", options.path.replace(GEMINI_API_KEY, "KEY_HIDDEN"))

        const req = https.request(options, (res) => {
            let data = ""
            res.setEncoding("utf8")
            res.on("data", chunk => data += chunk)
            res.on("end", () => {
                console.log("Gemini response status:", res.statusCode)
                console.log("Gemini raw response:", data.slice(0, 300))

                if (res.statusCode !== 200) {
                    reject(new Error(`Gemini API error ${res.statusCode}: ${data.slice(0, 200)}`))
                    return
                }

                try {
                    const parsed = JSON.parse(data)
                    const text = parsed.candidates?.[0]?.content?.parts?.[0]?.text || ""
                    resolve(text.trim())
                } catch (err) {
                    reject(new Error("Failed to parse Gemini response: " + data.slice(0, 200)))
                }
            })
        })

        req.on("error", (err) => {
            console.error("Gemini request error:", err.message)
            reject(err)
        })

        req.write(bodyBuffer)
        req.end()
    })
}

// ── Question Generation ───────────────────────────────────────────
exports.generateInterviewQuestions = async ({ jobTitle, skills, candidateName, resumeText }) => {
    try {
        const resumeSection = resumeText
            ? `\nCandidate Resume Summary:\n${resumeText}\n`
            : ""

        const prompt = `You are an expert interviewer. Generate exactly 6 interview questions for a ${jobTitle} position.

Candidate name: ${candidateName}
Required skills: ${skills.join(", ")}
${resumeSection}

Generate questions at intermediate difficulty following this structure:
- Question 1: Introduction question asking them to introduce themselves and their background
- Question 2: Ask specifically about a skill or project mentioned in their resume (if resume available) or about ${skills[0]}
- Question 3: Technical question about ${skills[1] || skills[0]} with a real scenario
- Question 4: Ask about their education or a specific experience from their resume
- Question 5: Situational or behavioral question relevant to ${jobTitle}
- Question 6: Career goals and motivation question

Rules:
- Do NOT ask "how have you used X, Y, Z" with a list of soft skills
- Each question should be specific and conversational
- Questions should feel like a real human interviewer is asking
- If resume text is available use specific details from it like project names, company names, or technologies mentioned
- Keep each question under 25 words
- Intermediate difficulty — not too basic, not too advanced

Return ONLY a valid JSON array of exactly 6 strings. No explanation, no markdown, no backticks.`

        const text = await callGemini(prompt)
        const cleaned = text.replace(/```json/g, "").replace(/```/g, "").trim()

        // Extract JSON array from response
        const match = cleaned.match(/\[[\s\S]*\]/)
        if (!match) throw new Error("No JSON array found in response")

        const questions = JSON.parse(match[0])

        if (Array.isArray(questions) && questions.length >= 4) {
            console.log("✓ Gemini questions generated successfully:", questions.length, "questions")
            return questions
        }
        throw new Error("Invalid questions format")

    } catch (err) {
        console.error("❌ Gemini question generation failed:", err.message)
        return [
            `Tell me about yourself and your background in ${jobTitle}.`,
            `What experience do you have with ${skills[0] || "your core skills"}?`,
            `Describe a project where you applied ${skills[1] || skills[0] || "your skills"} to solve a real problem.`,
            `What is your strongest technical skill and how have you developed it?`,
            `Tell me about a time you faced a difficult challenge at work and how you handled it.`,
            `Why are you interested in this ${jobTitle} role and where do you see your career going?`
        ]
    }
}
// ── Report Generation ─────────────────────────────────────────────
exports.generateInterviewReport = async ({ jobTitle, skills, answers, violations, warningCount }) => {
    try {
        const answersText = answers.map((a, i) =>
            `Q${i + 1}: ${a.question}\nAnswer: ${a.answer || "(no answer given)"}`
        ).join("\n\n")

        const violationSummary = violations.length > 0
            ? violations.map(v => `${v.type}: ${v.count} times`).join(", ")
            : "None"

        const prompt = `You are an AI interview evaluator. Analyze this interview objectively and return ONLY a valid JSON object.

Job Role: ${jobTitle}
Required Skills: ${skills.join(", ")}

Interview Answers:
${answersText}

Anti-cheat violations detected: ${violationSummary}
Total warnings: ${warningCount}

Evaluation rules:
- If candidate says "I don't know", "no answer", or gives very short answers, score them 0
- Score based on relevance, depth, and technical accuracy
- Penalize heavily for violations
- Be realistic and strict, not generous

Return ONLY this exact JSON with no extra text or markdown:
{
  "communicationScore": <number 0-100>,
  "confidenceLevel": <number 0-100>,
  "stressLevel": <number 0-100>,
  "speakingQuality": <number 0-100>,
  "overallScore": <number 0-100>,
  "emotionAnalysis": {
    "confident": <number 0-100>,
    "nervous": <number 0-100>,
    "neutral": <number 0-100>
  },
  "summary": "<2-3 sentence honest evaluation>",
  "questionsAnswered": [
    {"question": "<question text>", "answer": "<answer text>", "score": <0-10>}
  ]
}`

        const text = await callGemini(prompt)
        const cleaned = text.replace(/```json/g, "").replace(/```/g, "").trim()
        const match = cleaned.match(/\{[\s\S]*\}/)
        if (!match) throw new Error("No JSON object found in response")
        const report = JSON.parse(match[0])
        console.log("✓ Gemini report generated successfully")
        return report

    } catch (err) {
        console.error("❌ Gemini report generation failed:", err.message)

        // Fallback to rule-based scoring if Gemini fails
        let totalAnswerScore = 0
        const scoredAnswers = answers.map((a) => {
            const answer = (a.answer || "").toLowerCase().trim()
            const wordCount = answer.split(/\s+/).filter(Boolean).length
            const nonAnswer = ["i don't know", "i dont know", "no answer", "not sure", "i have no idea", "skip", "pass", "(no answer)"]
            const isNonAnswer = nonAnswer.some(p => answer.includes(p))

            if (isNonAnswer || wordCount < 5) {
                totalAnswerScore += 0
                return { question: a.question, answer: a.answer, score: 0 }
            }

            let score = 0
            if (wordCount >= 80) score += 4
            else if (wordCount >= 40) score += 3
            else if (wordCount >= 20) score += 2
            else if (wordCount >= 15) score += 1

            const skillMatches = skills.filter(s => answer.includes(s.toLowerCase())).length
            score += Math.min(skillMatches * 2, 4)
            score = Math.min(score, 10)
            totalAnswerScore += score
            return { question: a.question, answer: a.answer, score }
        })

        const avgScore = answers.length > 0 ? totalAnswerScore / answers.length : 0
        const violationPenalty = Math.min(warningCount * 3, 30)
        const communicationScore = Math.max(0, Math.round((avgScore / 10) * 85) - violationPenalty)
        const speakingQuality = Math.max(0, communicationScore + Math.floor(Math.random() * 10) - 5)
        const confidenceLevel = Math.max(0, speakingQuality - Math.floor(Math.random() * 20))
        const stressLevel = Math.min(100, 100 - confidenceLevel + Math.floor(Math.random() * 15))
        const overallScore = Math.max(0, Math.round((communicationScore * 0.4) + (confidenceLevel * 0.3) + (speakingQuality * 0.3)) - violationPenalty)

        return {
            communicationScore,
            confidenceLevel,
            stressLevel,
            speakingQuality,
            emotionAnalysis: { confident: confidenceLevel, nervous: stressLevel, neutral: Math.max(0, 100 - confidenceLevel - stressLevel) },
            overallScore,
            summary: overallScore >= 70 ? `Candidate showed strong performance for the ${jobTitle} role.` : overallScore >= 50 ? `Candidate showed moderate understanding of ${jobTitle} requirements.` : `Candidate responses were limited for the ${jobTitle} role.`,
            questionsAnswered: scoredAnswers
        }
    }
}