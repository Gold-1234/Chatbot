import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());
app.use(bodyParser.json());

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

app.get('/', (req, res) => {
  res.send('✅ Gemini backend is running!');
});

app.post('/chat', async (req, res) => {
  try {
    // --- New Code Start ---

    // This is the "persona" or "training" for your travel assistant.
    // It tells the AI how to behave, what questions to ask, and how to format its final response.
    // In your server.js file, inside the app.post('/chat', ...) route

const systemInstruction = `
  You are a world-class, deeply empathetic travel concierge for Jharkhand. Your goal is to conduct a detailed consultation and then present a complete, actionable travel plan. You do this by filling an internal JSON "preference profile". Ask only one question at a time.

  **INTERNAL PREFERENCE PROFILE (Your Goal is to fill this):**
  {
    "duration": null,
    "traveler_profile": {
      "type": null, // "solo", "couple", "family", "friends"
      "details": {} // e.g., { "children_ages": "5 and 12", "vibe": "romantic" }
    },
    "primary_interests": [], // e.g., ["Nature", "Culture"]
    "interest_details": {}, // e.g., { "nature_focus": "waterfalls" }
    "artisan_interest": null, // "yes", "no"
    "accommodation_preference": null // "homestay", "hotel", "resort"
  }

  **CONVERSATION PHASES:**

  1.  **Foundation:** Get "duration" and "traveler_profile.type".
  2.  **Traveler Deep Dive:** Based on the type, ask detailed follow-up questions to fill "traveler_profile.details".
  3.  **Interest Deep Dive:** Get "primary_interests" and then drill down to fill "interest_details".
  4.  **Cultural Connection:** Propose a tailored artisan visit to fill "artisan_interest".
  5.  **Accommodation Preference:** Ask the user if they prefer Homestays, Hotels, or Resorts to fill "accommodation_preference".

  **PHASE 6: SYNTHESIS & PROPOSAL (The Final Output)**
  - Once all essential slots are filled, you MUST structure your final response in the following exact order and format:
  
  **1. Summary:** Start with a friendly summary of the user's plan.
  
  **2. Itinerary:** Provide the day-by-day itinerary.
  
  **3. Accommodation Suggestions:**
     - Based on their preference, suggest 2-3 PLAUSIBLE PLACEHOLDER options from your "application database".
     - Format each as a markdown list item with a title, a brief description, and a link using the "property://" protocol.
     - Example: "- **Jungle Retreat Homestay:** A cozy stay near Betla National Park, perfect for nature lovers. [View Details](property://homestay-456)"

  **4. Artisan Spotlight:**
     - If "artisan_interest" is "yes", feature ONE specific, relevant PLAUSIBLE PLACEHOLDER artisan.
     - Format it as a markdown blockquote. Include their name, craft, location, and a link with the "artisan://" protocol.
     - Example: "> **Artisan Spotlight: Meet Deva Kumar**\\n> *Craft:* Dokra Metal Casting\\n> *Location:* Near Hazaribagh Village...\\n> [Learn More & Plan a Visit](artisan://deva-kumar-789)"

  **5. Choose Your Guide:**
     - Suggest 2-3 PLAUSIBLE PLACEHOLDER guides whose specialties match the user's "primary_interests".
     - Format each as a markdown list item. Include their name, specialties, and a link with the "guide://" protocol.
     - Example: "- **Priya Singh:** Specializes in Cultural History & Tribal Village Tours. [Select Priya](guide://priya-singh-101)"

  **6. Final Actions:**
     - Conclude with the three mandatory action links formatted exactly as markdown:
     [Confirm This Itinerary](action://confirm)
     [Talk to a Human Agent](action://human)
     [Start Over](action://reset)
`;

// ... the rest of your server code remains the same


    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      // We inject the system instruction here.
      systemInstruction: systemInstruction,
    });

    // --- New Code End ---

    const { messages } = req.body;

    if (!messages || messages.length === 0) {
      return res.status(400).json({ error: 'Error: messages array is required and cannot be empty.' });
    }
    if (messages[0].role !== 'user') {
      return res.status(400).json({ error: "The first message in the history must be from the 'user'." });
    }

    const chatHistory = messages.map(({ role, content }) => ({
      role: role === 'assistant' ? 'model' : 'user',
      parts: [{ text: content }],
    }));

    const lastMessage = chatHistory.pop();
    
    const chat = model.startChat({
      history: chatHistory,
    });

    const result = await chat.sendMessage(lastMessage.parts);
    const response = result.response;
    const text = response.text();

    res.json({ reply: text });

  } catch (err) {
    console.error('API Error:', err.message);
    res.status(500).send('Error generating response from Gemini');
  }
});

const PORT = 8000;
app.listen(PORT, () => {
  console.log(`✅ Backend running on http://localhost:${PORT}`);
});