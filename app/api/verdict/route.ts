import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const { imageBase64, context } = await req.json();

    const contextLine = context?.trim()
      ? `\n추가 정보: ${context.trim()}`
      : "";

    const prompt = `당신은 정리정돈 전문가입니다. 이 물건 사진을 보고 버릴지 판단해주세요.${contextLine}

다음 JSON 형식으로만 응답하세요:
{
  "verdict": "버려" | "보류" | "보관",
  "verdictReason": "한 줄 핵심 이유 (15자 이내)",
  "scores": {
    "recentUse": 1-5,
    "replaceable": 1-5,
    "spaceUse": 1-5,
    "emotionalValue": 1-5,
    "repurchaseCost": 1-5
  },
  "detail": "상세 판단 이유 (2-3문장)",
  "recommendation": "구체적 행동 제안 (1문장)",
  "sellPost": "중고거래 올릴 문구 (verdict가 버려/보류일 때만, 없으면 null)"
}

점수 기준:
- recentUse: 최근 사용 빈도 (1=전혀 안씀, 5=자주 씀)
- replaceable: 대체 가능성 (1=대체 불가, 5=쉽게 대체 가능)
- spaceUse: 공간 차지 (1=거의 안차지, 5=많이 차지)
- emotionalValue: 감정/기억 가치 (1=없음, 5=매우 높음)
- repurchaseCost: 재구매 비용 (1=매우 저렴, 5=매우 비쌈)

버려: recentUse 낮고 replaceable 높고 emotionalValue 낮을 때
보관: recentUse 높거나 emotionalValue 높거나 repurchaseCost 높을 때
보류: 그 중간, 확신이 없을 때`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      max_tokens: 500,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            {
              type: "image_url",
              image_url: { url: imageBase64, detail: "low" },
            },
          ],
        },
      ],
    });

    const data = JSON.parse(response.choices[0].message.content!);
    return NextResponse.json(data);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "판단 중 오류가 발생했어요" }, { status: 500 });
  }
}
