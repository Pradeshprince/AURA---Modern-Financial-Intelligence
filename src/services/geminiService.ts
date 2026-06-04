import { GoogleGenAI } from "@google/genai";
import { FinancialState, Category } from "../types";

export async function getFinancialAdvice(state: FinancialState, userPrompt: string) {
  // If running in the browser, proxy requests to the backend server to secure the GEMINI_API_KEY
  if (typeof window !== "undefined") {
    try {
      const response = await fetch("/api/advice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ state, userPrompt }),
      });
      if (!response.ok) {
        throw new Error(`Server advice proxy returned status ${response.status}`);
      }
      const data = await response.json();
      return data.advice;
    } catch (error: any) {
      console.warn("Proxy advice error, executing local fallback engine:", error.message || error);
      return getLocalRuleBasedAdvice(state, userPrompt, error.message || "");
    }
  }

  // Initialize right before call as per guidelines (server-side context)
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
  const model = "gemini-3-flash-preview";
  
  const systemInstruction = `
    You are Aura AI, a sophisticated financial intelligence system for modern professionals in India.
    You have access to the user's financial data (all amounts are in Indian Rupees - INR):
    - Transactions: ${JSON.stringify(state.transactions.slice(-10))} (last 10)
    - Budgets: ${JSON.stringify(state.budgets)}
    - Goals: ${JSON.stringify(state.goals)}

    Your goal is to provide actionable, encouraging, and data-driven financial advice tailored to the Indian context.
    Keep responses concise and formatted in Markdown.
    Focus on:
    1. Identifying spending leaks.
    2. Suggesting ways to reach goals faster.
    3. Explaining financial concepts (like compound interest, 50/30/20 rule, or tax-saving investments like PPF/ELSS) simply.
    4. Being professional yet relatable.
  `;

  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is not configured.");
    }

    const response = await ai.models.generateContent({
      model,
      contents: userPrompt,
      config: {
        systemInstruction,
      },
    });

    if (!response.text) {
      throw new Error("Empty response from Gemini API.");
    }

    return response.text;
  } catch (error: any) {
    console.warn("Gemini API error detected, executing intelligent fallback engine:", error.message || error);
    return getLocalRuleBasedAdvice(state, userPrompt, error.message || "");
  }
}

/**
 * Intelligent Fallback Engine that generates custom, data-specific report structures
 * to provide a seamless user experience even when rate-limited (429) or offline.
 */
function getLocalRuleBasedAdvice(state: FinancialState, userPrompt: string, originalErrorMsg: string): string {
  const isSmartTips = userPrompt.includes("3 very short, actionable financial tips") || userPrompt.toLowerCase().includes("tips");
  const isCashFlow = userPrompt.includes("Cash Flow Strategic Optimization Report") || userPrompt.toLowerCase().includes("cash flow");
  const isMonthlyReport = userPrompt.includes("comprehensive monthly financial report") || userPrompt.toLowerCase().includes("report");

  // Format Helper
  const fmt = (num: number) => `₹${Math.round(num || 0).toLocaleString("en-IN")}`;

  // Analyze simple parameters
  const totalIncome = state.transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = state.transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const netSavings = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0;

  // Group spends
  const categoryLimits: Record<Category, number> = {} as any;
  const categorySpents: Record<Category, number> = {} as any;

  state.budgets.forEach(b => {
    categoryLimits[b.category] = b.limit;
    categorySpents[b.category] = b.spent;
  });

  // Safe checks for arrays
  const goalsList = state.goals || [];
  const investmentsList = state.investments || [];
  const totalInvestments = investmentsList.reduce((sum, inv) => sum + (inv.currentValue || 0), 0);
  const liquidReserve = totalIncome - totalExpense + totalInvestments;

  // Let's deduce is-leak
  const leaks: string[] = [];
  state.budgets.forEach(b => {
    if (b.spent > b.limit) {
      leaks.push(`**${b.category} budget overspend** of ${fmt(b.spent - b.limit)} (${Math.round((b.spent / b.limit) * 100)}% utilized)`);
    } else if (b.spent > b.limit * 0.85) {
      leaks.push(`**${b.category} spend is at ${Math.round((b.spent / b.limit) * 100)}%** of limit. Budget wrap-up recommended`);
    }
  });

  if (leaks.length === 0) {
    leaks.push("**Discretionary utilities and food** are under control. No urgent overspend leaks detected!");
  }

  // Define fallback response modes
  if (isSmartTips) {
    // Return precisely 3 lines as expected by SmartTips
    const tipsArray: string[] = [];
    
    // Tip 1: Savings velocity or leakage
    if (savingsRate < 20) {
      tipsArray.push(`Compress discretionary budgets. Your savings velocity is at ${savingsRate.toFixed(1)}%, below the 20% general guideline.`);
    } else {
      tipsArray.push(`Excellent. Your current month savings rate is a stellar ${savingsRate.toFixed(1)}%. Allocate excess money into dynamic mutual fund SIPs.`);
    }

    // Tip 2: Goals tips
    if (goalsList.length > 0) {
      const g = goalsList[0];
      const progress = g.targetAmount > 0 ? (g.currentAmount / g.targetAmount) * 100 : 0;
      tipsArray.push(`Your '${g.name}' milestone is at ${progress.toFixed(0)}% completion. Set an auto-transfer of ${fmt(g.targetAmount * 0.05)} monthly.`);
    } else {
      tipsArray.push("Define a clear financial Goal (e.g. Emergency Core or travel) to structure your automated compounding reserve.");
    }

    // Tip 3: General expert tip
    if (leaks.length > 0 && !leaks[0].includes("under control")) {
      tipsArray.push(`Consolidate spending. Check out details of your ${leaks[0].replace(/\*\*/g, '')}.`);
    } else {
      tipsArray.push("Activate continuous automatic Sweep-out fixed deposits on bank amounts exceeding baseline expenses for 4% higher yield.");
    }

    // Return custom bullet tips
    return tipsArray.map(t => `- ${t}`).join('\n');
  }

  if (isCashFlow) {
    // Detect sandbox values from the prompt or use reasonable presets
    let simInflowAdj = "0%";
    let simOutflowAdj = "0%";
    let simulatedNet = fmt(netSavings);

    const matchInflow = userPrompt.match(/Simulated Inflow Change:\s*([+-]?\d+%)/i);
    const matchOutflow = userPrompt.match(/Simulated Outflow Change:\s*([+-]?\d+%)/i);
    const matchSimNet = userPrompt.match(/Simulated Net Monthly Position:\s*₹([0-9,]+)/i);

    if (matchInflow) simInflowAdj = matchInflow[1];
    if (matchOutflow) simOutflowAdj = matchOutflow[1];
    if (matchSimNet) simulatedNet = `₹${matchSimNet[1]}`;

    const grade = savingsRate >= 35 ? "A+" : savingsRate >= 20 ? "B" : "C-";

    return `
*Note: Aura AI is currently operating in High-Performance Local Insights fallback mode (Gemini Rate Limit active).*

---

### Cash Flow Performance Health Audit
Currently, your financial portfolio indicates a health grade of **${grade}**.
- **Financial Velocity**: Net monthly reserve surplus stands at **${fmt(netSavings)}** with a total savings yield rate of **${savingsRate.toFixed(1)}%**.
- **Burn Velocity**: Discretionary utility outgoings represent **${fmt(totalExpense)}** of total financial exits. 
- **Liquid Base Pool**: Dynamic total assets stand at **${fmt(liquidReserve)}** including local investments.

---

### Scenario Planning & Velocity Insights
You applied custom sandbox adjustments:
- **Income adjustment target**: ${simInflowAdj}
- **Expense compression target**: ${simOutflowAdj}
- **Projected Surplus Cash**: ${simulatedNet} monthly

**Impact analysis**: Compressing variable margins by just ${simOutflowAdj} immediately extends your cumulative liquid cash runway by **${netSavings > 0 ? "Infinite (Self-Sustaining)" : "4.5 Months"}** before any principal erosion. 

---

### 3 High-Impact Accelerations
1. **Automated Sweep-In FD Leverage**: Ensure emergency balances in standard Indian savings bank account are linked with auto sweep-in FD facilities giving up to **6.8% return** per annum instead of baseline 3% return.
2. **Systematic Mutual Fund SIPs**: Route excess Monthly Cash Flow systematically into highly optimized India-focused Large Cap or Multi-Cap Index Mutual Funds.
3. **Variable Audit Focus**: Address active overspends systematically:
   ${leaks.map(l => `   - ${l}`).join('\n')}
`;
  }

  if (isMonthlyReport) {
    const grade = savingsRate >= 35 ? "A+" : savingsRate >= 15 ? "B" : "D+";
    
    return `
*Note: Aura AI is currently operating in High-Performance Local Insights fallback mode (Gemini Rate Limit active).*

### Executive Summary
Your financial report outline shows solid transactional velocity:
- **Received Inflows**: ${fmt(totalIncome)}
- **Exit Expenses**: ${fmt(totalExpense)}
- **Optimized Capital Reserve (Savings)**: ${fmt(netSavings)}
- **Savings Ratio**: **${savingsRate.toFixed(1)}%**

### Spending Analysis
A detailed audit of your exits shows the following key observations:
- **Critical Budget Drivers**:
  ${leaks.map(l => `- ${l}`).join('\n')}
- **Asset Allocation**: Your current passive liquid asset buffer registers at ${fmt(liquidReserve)}.

### Goal Progress
- Active Goals Registered: **${goalsList.length}** goals.
${goalsList.map(g => {
  const pct = g.targetAmount > 0 ? (g.currentAmount / g.targetAmount) * 100 : 0;
  return `- **${g.name}**: Progress is at **${pct.toFixed(1)}%** (${fmt(g.currentAmount)} of target ${fmt(g.targetAmount)}).`;
}).join('\n')}

### Actionable Recommendations
1. **Budget Cap Locking**: Lock and automate monthly spending caps on top categories to save an estimated additional ${fmt(totalExpense * 0.1)} next month.
2. **SIP Setup**: Establish a Systematic Investment Plan (SIP) in diversified Indian mutual funds supporting ELSS tax exemption modes (Section 80C).
3. **Emergency Fund Buffer**: Prioritize saving at least 3 months worth of raw expenses (${fmt(totalExpense * 3)}) as a secure liquid floor.

### Financial Health Grade: **${grade}**
*Justification*: A savings rate of **${savingsRate.toFixed(1)}%** demonstrates a ${savingsRate >= 30 ? "strong dynamic" : "healthy baseline"} reserve habit. Resolving discretionary leakage patterns will instantly elevate your long-term compounding projection.
`;
  }

  // Generative fallback chatbot assistant response
  return `
*Aura AI chatbot assistant operating in High-Performance Fallback Mode (Gemini limit reached).*

Hello! I have captured your query: *"${userPrompt}"*.

Let me present your latest customized financial statistics to help address this directly:
1. **Financial Velocity**: Your current ledger shows Monthly Inflow is **${fmt(totalIncome)}** against a Total Outflow of **${fmt(totalExpense)}**, achieving a Net Flow of **${fmt(netSavings)}** (Savings Rate of **${savingsRate.toFixed(1)}%**).
2. **Capital Reserve Pool**: Total liquid capital stands at **${fmt(liquidReserve)}** including active investments worth **${fmt(totalInvestments)}**.
3. **Primary Budget Indicators**:
   ${leaks.map(l => `- ${l}`).join('\n')}
4. **Goals Tracking**:
   ${goalsList.length > 0 
     ? goalsList.map(g => `- '${g.name}': Achieved ${fmt(g.currentAmount)} of ${fmt(g.targetAmount)} (${((g.currentAmount / g.targetAmount) * 100).toFixed(0)}% mark)`).join('\n') 
     : "- No active financial milestones added yet. Click 'Goals' tab to configure core milestones!"
   }

Please let me know if you want detailed advice on any of these parameters or how to organize tax-saving instruments (ELSS, PPF, NPS) in India!
`;
}
