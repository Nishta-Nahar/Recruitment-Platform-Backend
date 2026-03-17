// ── Question Generation (no AI needed) ───────────────────────────
exports.generateInterviewQuestions = async ({ jobTitle, skills, candidateName }) => {
    const skillList = skills.slice(0, 3).join(", ")

    const questions = [
        `Tell me about yourself and why you are interested in the ${jobTitle} role.`,
        `Can you walk me through your experience with ${skills[0] || "your primary skill"}?`,
        `How have you used ${skillList} in a real project? Give me a specific example.`,
        `What is your biggest strength that makes you a good fit for this ${jobTitle} position?`,
        `Describe a challenging problem you faced at work or in a project and how you solved it.`,
        `Where do you see yourself in the next 3 years, and how does this role fit into that plan?`
    ]

    return questions
}

// ── Report Generation (rule-based scoring) ───────────────────────
exports.generateInterviewReport = async ({ jobTitle, skills, answers, violations, warningCount }) => {

    // Score based on answer length and keyword matches
    let totalAnswerScore = 0
    const scoredAnswers = answers.map((a, i) => {
        const wordCount = a.answer.split(" ").filter(Boolean).length
        const hasKeywords = skills.some(s =>
            a.answer.toLowerCase().includes(s.toLowerCase())
        )

        // Score: longer answers + skill mentions = better score
        let score = 0
        if (wordCount > 50) score += 4
        else if (wordCount > 20) score += 3
        else if (wordCount > 10) score += 2
        else if (wordCount > 3) score += 1

        if (hasKeywords) score += 3
        score = Math.min(score, 10)

        totalAnswerScore += score
        return { question: a.question, answer: a.answer, score }
    })

    const avgAnswerScore = answers.length > 0
        ? totalAnswerScore / answers.length
        : 0

    // Penalty for violations
    const violationPenalty = Math.min(warningCount * 3, 30)

    // Calculate scores
    const communicationScore = Math.max(10, Math.round((avgAnswerScore / 10) * 100) - violationPenalty)
    const speakingQuality = Math.max(10, communicationScore - 5 + Math.floor(Math.random() * 10))
    const confidenceLevel = Math.max(10, speakingQuality - Math.floor(Math.random() * 15))
    const stressLevel = Math.min(90, 100 - confidenceLevel + Math.floor(Math.random() * 20))
    const overallScore = Math.max(10, Math.round(
        (communicationScore * 0.4) + (confidenceLevel * 0.3) + (speakingQuality * 0.3) - violationPenalty
    ))

    const summary = overallScore >= 75
        ? `${answers[0]?.answer?.split(" ").slice(0, 3).join(" ") || "The candidate"} demonstrated strong communication and relevant technical knowledge for the ${jobTitle} role.`
        : overallScore >= 50
            ? `The candidate showed moderate understanding of the ${jobTitle} requirements. Some areas need improvement.`
            : `The candidate's responses were limited. Further evaluation recommended before proceeding.`

    return {
        communicationScore,
        confidenceLevel,
        stressLevel,
        speakingQuality,
        emotionAnalysis: {
            confident: confidenceLevel,
            nervous: stressLevel,
            neutral: Math.max(0, 100 - confidenceLevel - stressLevel)
        },
        overallScore,
        summary,
        questionsAnswered: scoredAnswers
    }
}