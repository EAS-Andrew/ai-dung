import { OpenAIClient, AzureKeyCredential } from '@azure/openai';
import { GameState } from '@/types';

const client = new OpenAIClient(
  process.env.AZURE_OPENAI_ENDPOINT!,
  new AzureKeyCredential(process.env.AZURE_OPENAI_API_KEY!)
);

const DEPLOYMENT_NAME = process.env.AZURE_OPENAI_DEPLOYMENT_NAME || 'gpt-4';

export interface ActionOption {
  id: string;
  description: string;
}

export async function detectActions(
  transcription: string,
  gameContext: GameState,
  scenePrompt: string
): Promise<ActionOption[]> {
  const systemPrompt = `You are an action detection agent for an interactive story game. 
Analyze the conversation transcription and extract 2-4 clear, actionable decisions that the players are considering.
Each action should be a specific choice that would move the story forward.
If the transcription doesn't contain clear actions, return an empty array.
Return ONLY a JSON array of action objects with "id" and "description" fields.`;

  const userPrompt = `Scene: ${scenePrompt}

Current Story: ${gameContext.currentStory || 'The story has just begun.'}

Recent Conversation:
${transcription}

Extract actionable decisions as a JSON array:`;

  try {
    const response = await client.getChatCompletions(DEPLOYMENT_NAME, [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ], {
      responseFormat: { type: 'json_object' },
      temperature: 0.7,
      maxTokens: 500,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) return [];

    const parsed = JSON.parse(content);
    // Handle both { actions: [...] } and [...] formats
    const actions = Array.isArray(parsed) ? parsed : parsed.actions || [];
    
    return actions.map((action: any, index: number) => ({
      id: action.id || `action-${index}`,
      description: action.description || action,
    }));
  } catch (error) {
    console.error('Error detecting actions:', error);
    return [];
  }
}

export async function generateStory(
  action: string,
  gameContext: GameState,
  scenePrompt: string
): Promise<string> {
  const systemPrompt = `You are a creative storyteller for an interactive multiplayer game. 
Generate an engaging story continuation based on the players' chosen action.
Keep it to 2-3 paragraphs. End on an interesting moment that invites further action.`;

  const userPrompt = `Scene Setting: ${scenePrompt}

Story So Far:
${gameContext.currentStory || 'The story has just begun.'}

Players' Action: ${action}

Continue the story:`;

  try {
    const response = await client.getChatCompletions(DEPLOYMENT_NAME, [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ], {
      temperature: 0.9,
      maxTokens: 500,
    });

    return response.choices[0]?.message?.content || 'The story continues...';
  } catch (error) {
    console.error('Error generating story:', error);
    return 'The story continues, but something mysterious happened...';
  }
}
