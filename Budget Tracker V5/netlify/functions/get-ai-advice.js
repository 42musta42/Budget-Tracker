// Netlify Function for Google Gemini AI
const fetch = require('node-fetch');

exports.handler = async (event, context) => {
  // 1. Only allow POST requests
  if (event.httpMethod !== 'POST') {
    return { 
      statusCode: 405,
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ error: 'Method Not Allowed' })
    };
  }

  // 2. Parse the budget data from the request
  let budgetData;
  try {
    budgetData = JSON.parse(event.body);
    if (!budgetData || !budgetData.spendingByCategory) {
      throw new Error("Missing required budget data");
    }
  } catch (error) {
    console.error("Error parsing request body:", error);
    return { 
      statusCode: 400,
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ error: 'Bad Request: Invalid data format.' })
    };
  }

  // 3. Get API Key from Netlify environment variables
  // Make sure in Netlify: Site Settings > Environment Variables
  // Key name: YOUR_AI_API_KEY (or GOOGLE_AI_KEY or GEMINI_API_KEY)
  const apiKey = process.env.YOUR_AI_API_KEY || 
                 process.env.GOOGLE_AI_KEY || 
                 process.env.GEMINI_API_KEY;
  
  console.log("Checking for API keys...");
  console.log("YOUR_AI_API_KEY exists:", !!process.env.YOUR_AI_API_KEY);
  console.log("GOOGLE_AI_KEY exists:", !!process.env.GOOGLE_AI_KEY);
  console.log("GEMINI_API_KEY exists:", !!process.env.GEMINI_API_KEY);
  
  if (!apiKey) {
    console.error("AI API Key is not configured in Netlify environment variables.");
    return { 
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ 
        advice: 'AI service is not configured. Please add YOUR_AI_API_KEY to Netlify environment variables.',
        error: 'Missing API key'
      })
    };
  }

  console.log("API key found, making request to Google AI...");

  // 4. Prepare the AI request for Google Gemini API
  const aiApiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`;
  
  const prompt = `Analyze this monthly budget data (Income: $${budgetData.monthlyIncome}, Spent: $${budgetData.totalSpent}, Spending by Category: ${JSON.stringify(budgetData.spendingByCategory)}) and provide one concise, actionable financial saving tip based ONLY on the provided numbers. Be friendly and encouraging. Focus on the single most impactful area for potential savings. Keep response under 50 words.`;

  // Request body structure for Gemini
  const requestBody = {
    contents: [{
      parts: [{
        text: prompt
      }]
    }],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 100
    }
  };

  try {
    // 5. Make the secure call to Google AI
    console.log("Sending request to Google AI API...");
    
    const response = await fetch(aiApiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    });

    console.log("Google AI response status:", response.status);

    if (!response.ok) {
      const errorBody = await response.json();
      console.error("AI API Error:", JSON.stringify(errorBody, null, 2));
      
      // Provide user-friendly messages
      let userMessage = "Sorry, couldn't get AI advice right now.";
      if (response.status === 400) {
        userMessage = "Invalid API request. Please check configuration.";
      } else if (response.status === 403 || response.status === 401) {
        userMessage = "API key authentication failed. Please check your key.";
      } else if (response.status === 429) {
        userMessage = "API rate limit reached. Please try again later.";
      }
      
      return {
        statusCode: 200, // Return 200 so frontend shows the message
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          advice: userMessage,
          error: errorBody.error?.message || `API Error ${response.status}`
        })
      };
    }

    const aiResult = await response.json();
    console.log("AI response received successfully");
    
    // 6. Extract the advice text from Gemini's response
    const adviceText = aiResult.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "Could not generate advice right now.";

    console.log("Generated advice:", adviceText);

    // 7. Return the advice
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ advice: adviceText })
    };

  } catch (error) {
    console.error("Error calling AI API:", error.message);
    console.error("Error stack:", error.stack);
    
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ 
        advice: "Sorry, couldn't get AI advice due to a server error. Please try again later.",
        error: error.message
      })
    };
  }
};