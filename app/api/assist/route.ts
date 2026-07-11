import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai'
import { venues } from '@/data/venues'
import { languages } from '@/data/languages'
import { getStaffLanguageForVenue } from '@/lib/venueLookup'
import { isKnownQuestionKey, type KnownQuestionKey } from '@/lib/knownQuestions'
import { clampIconType, clampStatus } from '@/lib/visualAnswer'
import type { ProseAssistResult, VisualAssistResult, VisualAnswerStep } from '@/lib/assist'

export const runtime = 'edge'

const MAX_QUESTION_LENGTH = 500

interface AssistRequestBody {
  question: string
  languageCode: string
  venueId: string
  questionKey?: KnownQuestionKey
}

function isValidRequestBody(body: unknown): body is AssistRequestBody {
  if (typeof body !== 'object' || body === null) return false
  const candidate = body as Record<string, unknown>
  if (typeof candidate.question !== 'string') return false
  if (candidate.question.length === 0 || candidate.question.length > MAX_QUESTION_LENGTH) return false
  if (typeof candidate.languageCode !== 'string') return false
  if (!languages.some((l) => l.code === candidate.languageCode)) return false
  if (typeof candidate.venueId !== 'string') return false
  if (!venues.some((v) => v.id === candidate.venueId)) return false
  if (candidate.questionKey !== undefined && !isKnownQuestionKey(candidate.questionKey)) return false
  return true
}

function buildContext(venueId: string) {
  const venue = venues.find((v) => v.id === venueId)
  if (!venue) return null
  const { transit, gates, prohibitedItems, permittedNotes, accessibility, timingGuidance, amenities, parking } = venue
  return { transit, gates, prohibitedItems, permittedNotes, accessibility, timingGuidance, amenities, parking }
}

const proseResponseSchema = {
  type: SchemaType.OBJECT,
  properties: {
    questionInStaffLanguage: { type: SchemaType.STRING },
    answerInFanLanguage: { type: SchemaType.STRING },
    answerInStaffLanguage: { type: SchemaType.STRING },
    grounded: { type: SchemaType.BOOLEAN },
  },
  required: ['questionInStaffLanguage', 'answerInFanLanguage', 'answerInStaffLanguage', 'grounded'],
}

const visualResponseSchema = {
  type: SchemaType.OBJECT,
  properties: {
    questionInStaffLanguage: { type: SchemaType.STRING },
    titleInFanLanguage: { type: SchemaType.STRING },
    titleInStaffLanguage: { type: SchemaType.STRING },
    introInFanLanguage: { type: SchemaType.STRING },
    introInStaffLanguage: { type: SchemaType.STRING },
    steps: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          iconType: { type: SchemaType.STRING },
          labelInFanLanguage: { type: SchemaType.STRING },
          labelInStaffLanguage: { type: SchemaType.STRING },
          metaInFanLanguage: { type: SchemaType.STRING },
          metaInStaffLanguage: { type: SchemaType.STRING },
          status: { type: SchemaType.STRING },
        },
        required: ['iconType', 'labelInFanLanguage', 'labelInStaffLanguage'],
      },
    },
    grounded: { type: SchemaType.BOOLEAN },
  },
  required: [
    'questionInStaffLanguage',
    'titleInFanLanguage',
    'titleInStaffLanguage',
    'introInFanLanguage',
    'introInStaffLanguage',
    'steps',
    'grounded',
  ],
}

function buildProseSystemInstruction(
  context: NonNullable<ReturnType<typeof buildContext>>,
  languageCode: string,
  staffLanguageCode: string
): string {
  return `You are a factual match-day logistics assistant. Answer ONLY using the venue context JSON provided below. If the answer is not present in the context, say so plainly and suggest the fan check with venue staff or the official venue website — never invent a transit route, time, or policy that is not in the context.

Venue context:
${JSON.stringify(context)}

Respond as JSON matching the required schema. "questionInStaffLanguage" must be the fan's original question translated into the language with code "${staffLanguageCode}" (translate only — never change what's being asked). "answerInFanLanguage" must be written in the language with code "${languageCode}". "answerInStaffLanguage" must be the same answer written in the language with code "${staffLanguageCode}". Set "grounded" to false if the context did not contain the answer, true otherwise. Keep both answers concise, warm, and practical.`
}

const VISUAL_QUESTION_GUIDANCE: Record<KnownQuestionKey, string> = {
  transit:
    'This is a "how do I get there" question. Build steps from the venue\'s "transit" array: one step per relevant leg (e.g. a walk step to reach the station/stop using iconType "walk", then a ride step using iconType "train" or "bus" matching the option\'s mode, then a walk step to the gate using iconType "gate"). Only set a step\'s meta field when the context contains an explicit number for that leg (for example a "rideDurationMin" field, or an explicit duration stated in a "note" field) — omit meta entirely otherwise. Never state stop counts, walking minutes, or distances that are not explicitly present in the context.',
  bring:
    'This is a "what can I bring in" question. Build one step per item: prohibited items from "prohibitedItems" get iconType "cancelCircle" and status "warn"; permitted items from "permittedNotes" get iconType "checkCircle" and status "ok". Do not invent a bag-size limit or item that is not listed in the context.',
  leaveTime:
    'This is a "when should I leave" question. Build steps describing timing context only — for example a step for the general arrival guidance using iconType "schedule". Do NOT state a specific leave-by clock time yourself; the app computes and displays that separately. Never invent a number not present in "timingGuidance" or "gates".',
  return:
    'This is a "getting back after the match" question. Build one step from "timingGuidance.postMatchNote" using iconType "uTurn", plus one step per relevant "transit" option (for the return direction) using iconType "train" or "bus" matching its mode. Only include a duration in meta when explicitly present in the context.',
}

function buildVisualSystemInstruction(
  questionKey: KnownQuestionKey,
  context: NonNullable<ReturnType<typeof buildContext>>,
  languageCode: string,
  staffLanguageCode: string
): string {
  return `You are a factual match-day logistics assistant. Answer ONLY using the venue context JSON provided below. ${VISUAL_QUESTION_GUIDANCE[questionKey]}

Venue context:
${JSON.stringify(context)}

Respond as JSON matching the required schema. "questionInStaffLanguage" must be the fan's original question translated into the language with code "${staffLanguageCode}" (translate only — never change what's being asked). Every "InFanLanguage" field must be written in the language with code "${languageCode}". Every "InStaffLanguage" field must be the same content written in the language with code "${staffLanguageCode}". Set "grounded" to false if the context does not contain enough information to answer, true otherwise. Keep steps concise and practical. Never add a fact, number, or detail that is not present in the provided context.`
}

export async function POST(request: NextRequest) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  if (!isValidRequestBody(body)) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const context = buildContext(body.venueId)
  if (!context) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'Assistant unavailable' }, { status: 502 })
  }

  const staffLanguageCode = getStaffLanguageForVenue(body.venueId)

  try {
    const genAI = new GoogleGenerativeAI(apiKey)

    if (body.questionKey) {
      const model = genAI.getGenerativeModel({
        model: 'gemini-2.5-flash',
        systemInstruction: buildVisualSystemInstruction(body.questionKey, context, body.languageCode, staffLanguageCode),
        generationConfig: { responseMimeType: 'application/json', responseSchema: visualResponseSchema },
      })

      const result = await model.generateContent(`Fan question: ${body.question}`)
      const parsed = JSON.parse(result.response.text()) as Partial<{
        questionInStaffLanguage: string
        titleInFanLanguage: string
        titleInStaffLanguage: string
        introInFanLanguage: string
        introInStaffLanguage: string
        steps: unknown[]
        grounded: boolean
      }>

      if (
        typeof parsed.questionInStaffLanguage !== 'string' ||
        typeof parsed.titleInFanLanguage !== 'string' ||
        typeof parsed.titleInStaffLanguage !== 'string' ||
        typeof parsed.introInFanLanguage !== 'string' ||
        typeof parsed.introInStaffLanguage !== 'string' ||
        !Array.isArray(parsed.steps) ||
        typeof parsed.grounded !== 'boolean'
      ) {
        return NextResponse.json({ error: 'Assistant unavailable' }, { status: 502 })
      }

      const steps: VisualAnswerStep[] = parsed.steps.flatMap((rawStep) => {
        const step = rawStep as Record<string, unknown>
        if (typeof step.labelInFanLanguage !== 'string' || typeof step.labelInStaffLanguage !== 'string') {
          return []
        }
        const status = clampStatus(step.status)
        const built: VisualAnswerStep = {
          iconType: clampIconType(step.iconType),
          labelInFanLanguage: step.labelInFanLanguage,
          labelInStaffLanguage: step.labelInStaffLanguage,
          ...(typeof step.metaInFanLanguage === 'string' ? { metaInFanLanguage: step.metaInFanLanguage } : {}),
          ...(typeof step.metaInStaffLanguage === 'string' ? { metaInStaffLanguage: step.metaInStaffLanguage } : {}),
          ...(status ? { status } : {}),
        }
        return [built]
      })

      const responseBody: VisualAssistResult = {
        format: 'visual',
        questionInStaffLanguage: parsed.questionInStaffLanguage,
        titleInFanLanguage: parsed.titleInFanLanguage,
        titleInStaffLanguage: parsed.titleInStaffLanguage,
        introInFanLanguage: parsed.introInFanLanguage,
        introInStaffLanguage: parsed.introInStaffLanguage,
        steps,
        grounded: parsed.grounded,
      }
      return NextResponse.json(responseBody, { status: 200 })
    }

    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      systemInstruction: buildProseSystemInstruction(context, body.languageCode, staffLanguageCode),
      generationConfig: { responseMimeType: 'application/json', responseSchema: proseResponseSchema },
    })

    const result = await model.generateContent(`Fan question: ${body.question}`)
    const parsed = JSON.parse(result.response.text()) as Partial<{
      questionInStaffLanguage: string
      answerInFanLanguage: string
      answerInStaffLanguage: string
      grounded: boolean
    }>

    if (
      typeof parsed.questionInStaffLanguage !== 'string' ||
      typeof parsed.answerInFanLanguage !== 'string' ||
      typeof parsed.answerInStaffLanguage !== 'string' ||
      typeof parsed.grounded !== 'boolean'
    ) {
      return NextResponse.json({ error: 'Assistant unavailable' }, { status: 502 })
    }

    const responseBody: ProseAssistResult = {
      format: 'prose',
      questionInStaffLanguage: parsed.questionInStaffLanguage,
      answerInFanLanguage: parsed.answerInFanLanguage,
      answerInStaffLanguage: parsed.answerInStaffLanguage,
      grounded: parsed.grounded,
    }
    return NextResponse.json(responseBody, { status: 200 })
  } catch {
    return NextResponse.json({ error: 'Assistant unavailable' }, { status: 502 })
  }
}
