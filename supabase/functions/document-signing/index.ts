import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface DocumentSigningRequest {
  provider: 'docusign' | 'hellosign';
  action: 'create_envelope' | 'get_status' | 'download';
  documentUrl?: string;
  signers: Array<{
    email: string;
    name: string;
    role?: string;
  }>;
  subject?: string;
  message?: string;
  envelopeId?: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { provider, action, documentUrl, signers, subject, message, envelopeId }: DocumentSigningRequest = await req.json();

    if (provider === 'docusign') {
      return await handleDocuSign(action, { documentUrl, signers, subject, message, envelopeId });
    } else if (provider === 'hellosign') {
      return await handleHelloSign(action, { documentUrl, signers, subject, message, envelopeId });
    } else {
      throw new Error('Unsupported document signing provider');
    }
  } catch (error: any) {
    console.error("Error in document-signing function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

async function handleDocuSign(action: string, params: any): Promise<Response> {
  const docusignBaseUrl = Deno.env.get('DOCUSIGN_BASE_URL') || 'https://demo.docusign.net/restapi';
  const docusignIntegratorKey = Deno.env.get('DOCUSIGN_INTEGRATOR_KEY');
  const docusignUserId = Deno.env.get('DOCUSIGN_USER_ID');
  const docusignAccountId = Deno.env.get('DOCUSIGN_ACCOUNT_ID');
  const docusignPrivateKey = Deno.env.get('DOCUSIGN_PRIVATE_KEY');

  if (!docusignIntegratorKey || !docusignUserId || !docusignAccountId || !docusignPrivateKey) {
    throw new Error('DocuSign credentials not configured');
  }

  // Generate JWT token for DocuSign authentication
  const authHeader = await generateDocuSignJWT(docusignIntegratorKey, docusignUserId, docusignPrivateKey);

  switch (action) {
    case 'create_envelope':
      const envelopeData = {
        emailSubject: params.subject || 'Please sign this document',
        emailBlurb: params.message || 'Please review and sign the attached document.',
        status: 'sent',
        documents: [
          {
            documentId: '1',
            name: 'Document to Sign',
            documentBase64: await fetchDocumentAsBase64(params.documentUrl),
            fileExtension: 'pdf',
          }
        ],
        recipients: {
          signers: params.signers.map((signer: any, index: number) => ({
            email: signer.email,
            name: signer.name,
            recipientId: (index + 1).toString(),
            tabs: {
              signHereTabs: [
                {
                  documentId: '1',
                  pageNumber: '1',
                  xPosition: '100',
                  yPosition: '100',
                }
              ]
            }
          }))
        }
      };

      const createResponse = await fetch(`${docusignBaseUrl}/v2.1/accounts/${docusignAccountId}/envelopes`, {
        method: 'POST',
        headers: {
          'Authorization': authHeader,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(envelopeData),
      });

      if (!createResponse.ok) {
        const errorData = await createResponse.text();
        throw new Error(`DocuSign API error: ${errorData}`);
      }

      const envelopeResult = await createResponse.json();
      return new Response(JSON.stringify(envelopeResult), {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });

    case 'get_status':
      if (!params.envelopeId) throw new Error('Envelope ID required');

      const statusResponse = await fetch(`${docusignBaseUrl}/v2.1/accounts/${docusignAccountId}/envelopes/${params.envelopeId}`, {
        headers: {
          'Authorization': authHeader,
        },
      });

      if (!statusResponse.ok) {
        const errorData = await statusResponse.text();
        throw new Error(`DocuSign API error: ${errorData}`);
      }

      const statusResult = await statusResponse.json();
      return new Response(JSON.stringify(statusResult), {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });

    default:
      throw new Error(`Unsupported DocuSign action: ${action}`);
  }
}

async function handleHelloSign(action: string, params: any): Promise<Response> {
  const hellosignApiKey = Deno.env.get('HELLOSIGN_API_KEY');
  
  if (!hellosignApiKey) {
    throw new Error('HelloSign API key not configured');
  }

  const authHeader = `Basic ${btoa(hellosignApiKey + ':')}`;

  switch (action) {
    case 'create_envelope':
      const requestData = new FormData();
      requestData.append('title', params.subject || 'Document to Sign');
      requestData.append('subject', params.subject || 'Please sign this document');
      requestData.append('message', params.message || 'Please review and sign the attached document.');
      
      params.signers.forEach((signer: any, index: number) => {
        requestData.append(`signers[${index}][email_address]`, signer.email);
        requestData.append(`signers[${index}][name]`, signer.name);
      });

      // Download and attach document
      if (params.documentUrl) {
        const documentResponse = await fetch(params.documentUrl);
        const documentBlob = await documentResponse.blob();
        requestData.append('file[0]', documentBlob, 'document.pdf');
      }

      const createResponse = await fetch('https://api.hellosign.com/v3/signature_request/send', {
        method: 'POST',
        headers: {
          'Authorization': authHeader,
        },
        body: requestData,
      });

      if (!createResponse.ok) {
        const errorData = await createResponse.text();
        throw new Error(`HelloSign API error: ${errorData}`);
      }

      const signatureResult = await createResponse.json();
      return new Response(JSON.stringify(signatureResult), {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });

    default:
      throw new Error(`Unsupported HelloSign action: ${action}`);
  }
}

async function generateDocuSignJWT(integratorKey: string, userId: string, privateKey: string): Promise<string> {
  // This is a simplified JWT generation - in production, use a proper JWT library
  // For now, return a placeholder that would need to be implemented with proper JWT signing
  return `Bearer ${Deno.env.get('DOCUSIGN_ACCESS_TOKEN') || 'placeholder_token'}`;
}

async function fetchDocumentAsBase64(url: string): Promise<string> {
  const response = await fetch(url);
  const arrayBuffer = await response.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  return btoa(String.fromCharCode(...bytes));
}

serve(handler);