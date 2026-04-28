module.exports = async function(request) {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-client-info, apikey'
  };

  // Handle CORS preflight
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const { evidenceId, controlId, textContent } = await request.json();

    // In a real scenario, we would use the InsForge AI SDK here:
    // const aiResponse = await insforge.ai.generateText({ prompt: ... })
    
    // For this MVP, we simulate an AI analysis
    const isCompliant = Math.random() > 0.3; // 70% chance of compliance
    const confidenceScore = Math.floor(Math.random() * 20) + 80; // 80-100 score

    const analysis = isCompliant 
      ? `The provided evidence satisfies the requirements for control ${controlId}. Key entities identified match the required scope. Document type, review cadence, and approval chain are all present and valid.`
      : `The provided evidence is insufficient for control ${controlId}. Missing explicit mention of review frequency and approval signatures. Recommend supplementing with additional attestation artifacts.`;

    const result = {
      evidenceId,
      controlId,
      status: isCompliant ? 'Compliant' : 'Non-Compliant',
      confidenceScore,
      analysis,
      identifiedEntities: {
        documentType: 'Policy Document',
        reviewers: ['Admin', 'Security Lead'],
        lastUpdated: new Date().toISOString(),
        complianceFramework: 'SOC2 TSC',
        extractedKeywords: ['access review', 'least privilege', 'quarterly audit']
      }
    };

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500
    });
  }
};
