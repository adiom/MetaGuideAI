import { createWorkflow, createStep } from "../inngest";
import { z } from "zod";
import { metaGuideAgent } from "../agents/metaGuideAgent";

const step1 = createStep({
  id: "use-agent",
  description: "Process user message with MetaGuide agent",
  inputSchema: z.object({
    message: z.string(),
    threadId: z.string(),
    chatId: z.string(),
  }),
  outputSchema: z.object({
    response: z.string(),
    chatId: z.string(),
  }),
  execute: async ({ inputData, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info('🔧 [MetaGuide-Step1] Starting agent execution with params:', inputData);
    
    const { message, threadId, chatId } = inputData;

    logger?.info('📝 [MetaGuide-Step1] Calling MetaGuide agent...');
    
    // ONLY call the agent's .generate() method - NO other logic
    const { text } = await metaGuideAgent.generate([
      { role: "user", content: message }
    ], {
      resourceId: "telegram-bot",
      threadId: threadId,
      maxSteps: 5,
    });

    logger?.info('✅ [MetaGuide-Step1] Agent response received', { responseLength: text.length });
    
    return { 
      response: text,
      chatId: chatId
    };
  }
});

const step2 = createStep({
  id: "send-reply",
  description: "Send agent response to Telegram",
  inputSchema: z.object({
    response: z.string(),
    chatId: z.string(),
  }),
  outputSchema: z.object({
    sent: z.boolean(),
  }),
  execute: async ({ inputData, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info('🔧 [MetaGuide-Step2] Starting Telegram send with params:', inputData);
    
    const { response, chatId } = inputData;
    
    if (!chatId) {
      logger?.error('❌ [MetaGuide-Step2] No chat ID provided');
      return { sent: false };
    }

    try {
      const botToken = process.env.TELEGRAM_BOT_TOKEN;
      if (!botToken) {
        logger?.error('❌ [MetaGuide-Step2] TELEGRAM_BOT_TOKEN not found');
        return { sent: false };
      }

      const telegramApiUrl = `https://api.telegram.org/bot${botToken}/sendMessage`;
      
      logger?.info('📝 [MetaGuide-Step2] Sending message to Telegram API...');
      
      const telegramResponse = await fetch(telegramApiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: response,
          parse_mode: 'HTML', // Allow basic HTML formatting
        }),
      });

      const result = await telegramResponse.json();
      
      if (telegramResponse.ok && result.ok) {
        logger?.info('✅ [MetaGuide-Step2] Message sent successfully to Telegram');
        return { sent: true };
      } else {
        logger?.error('❌ [MetaGuide-Step2] Failed to send message to Telegram', { error: result });
        return { sent: false };
      }
      
    } catch (error) {
      logger?.error('❌ [MetaGuide-Step2] Error sending message to Telegram:', error);
      return { sent: false };
    }
  }
});

export const metaGuideWorkflow = createWorkflow({
  id: "metaGuide-workflow",
  description: 'MetaGuide Telegram bot workflow',
  inputSchema: z.object({
    message: z.string(),
    threadId: z.string(),
    chatId: z.string(),
  }),
  outputSchema: z.object({
    sent: z.boolean(),
  })
})
  .then(step1)
  .then(step2)
  .commit();