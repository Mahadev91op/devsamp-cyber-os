import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Service from '@/lib/models/Service';
import { verifyToken } from '@/lib/auth';

const aiKnowledgeBase = {
  passport: {
    title: 'Passport Application Guide',
    documents: ['Aadhaar Card (with exact Date of Birth)', 'Address Proof (Electricity bill, water bill, or bank passbook)', 'Class 10th Marksheet (for Non-ECR status)', 'Passport size photograph (White background)'],
    steps: [
      'Fill application form online on Passport Seva Portal.',
      'Pay government fee of ₹1,500.',
      'Book appointment slot at nearest PSK (Passport Seva Kendra).',
      'Visit PSK with original documents for verification.',
      'Police verification will be scheduled at residential address.'
    ],
    tips: 'Ensure name spelling matches exactly across all submitted documents, especially Aadhaar Card and 10th Marksheet. Non-ECR status requires a minimum 10th grade pass.'
  },
  pan: {
    title: 'New PAN Card or Correction',
    documents: ['Aadhaar Card (Mandatory)', '2 Passport size photographs (recent, color)', 'Signature on blank white paper (for scanning)'],
    steps: [
      'Submit Form 49A (New) or Correction Form online via NSDL/UTIITSL.',
      'Pay fees: ₹107 (within India) or ₹1,017 (outside India).',
      'Perform Aadhaar e-KYC or upload scanned documents.',
      'Physical PAN card is delivered within 10-15 working days.'
    ],
    tips: 'Aadhaar must have full Date of Birth printed (DD/MM/YYYY) and mobile number linked for instant e-KYC/e-Sign.'
  },
  aadhaar: {
    title: 'Aadhaar Card Update Guide',
    documents: ['Aadhaar Card copy', 'Identity Proof (PAN, Voter ID, Passport)', 'Address Proof (Rent agreement, utility bill, bank statement)'],
    steps: [
      'Log in to UIDAI Self-Service Portal or visit Aadhaar Center.',
      'Select fields to update (Name, Address, DOB, Gender, Mobile, Photo/Biometrics).',
      'Pay ₹50 (Demographic update) or ₹100 (Biometric update).',
      'Download updated e-Aadhaar in 3-7 days using URN number.'
    ],
    tips: 'Biometric updates (fingerprints, iris, photo) can only be done at authorized physical Aadhaar Centers, not online.'
  },
  voter: {
    title: 'New Voter ID Registration (Form 6)',
    documents: ['Aadhaar Card', 'Passport size photograph', 'Age Proof (DOB certificate, 10th marksheet, or PAN)', 'Address Proof'],
    steps: [
      'Open National Voter Service Portal (NVSP) or Voter Helpline App.',
      'Fill Form 6 (New Voter) or Form 8 (Correction).',
      'Upload photo and scanned proofs.',
      'BLO (Booth Level Officer) visits house for verification.',
      'Voter card is shipped via post.'
    ],
    tips: 'Applicants must be 18 years of age or older on January 1st of the registration year.'
  },
  income: {
    title: 'Income Certificate',
    documents: ['Aadhaar Card', 'Salary Slip / IT Return / Employer Certificate', 'Ration Card copy', 'Self-Declaration Form signed by applicant', 'Land/Property tax receipt (if farming)'],
    steps: [
      'Apply via state e-District portal or local CSC/Jan Seva Kendra.',
      'Submit self-declaration along with family income proofs.',
      'Pay state government service charge (typically ₹30-50).',
      'Revenue officer (Tehsildar/Lekhpal) verifies details.',
      'Download approved certificate within 7-15 days.'
    ],
    tips: 'Declaration forms must state correct annual income from all sources. Giving false statements can lead to rejection.'
  },
  caste: {
    title: 'Caste Certificate (SC/ST/OBC)',
    documents: ['Aadhaar Card', 'Father or blood relative Caste Certificate (Crucial proof)', 'Land registry document / Domicile proof showing family residency since 1950/1993', 'Self-declaration form'],
    steps: [
      'Fill application on e-District portal or state CSC.',
      'Upload identity proof, address proof, and relative caste certificate.',
      'Tehsildar verifies family lineage and issues certificate.',
      'Certificate is valid for lifetime (OBC Non-Creamy Layer requires annual renewal).'
    ],
    tips: 'Ensure the blood relative caste certificate is issued by the same state/district authority.'
  },
  domicile: {
    title: 'Domicile / Residence Certificate',
    documents: ['Aadhaar Card', 'Ration Card or Voter Card', 'School Leaving Certificate / Birth Certificate', 'Self-declaration form', 'Proof of staying in state for last 10-15 years (Land records, utility bills)'],
    steps: [
      'Log in to state e-District portal.',
      'Submit proofs of continuous local residency.',
      'Verify details via revenue officer.',
      'Certificate issued within 10-15 days.'
    ],
    tips: 'Domicile certificate is required for state quota college admissions and state government job recruitment.'
  },
  railway: {
    title: 'IRCTC Railway Ticket Booking',
    documents: ['Passenger Name, Age, Gender', 'Valid ID Proof (Aadhaar, Voter ID, PAN - to carry during travel)', 'Choice of Berth/Seat preference'],
    steps: [
      'Open IRCTC website or app.',
      'Select Origin, Destination, Date, and Class (SL, 3A, 2A, 1A).',
      'Enter Passenger details correctly.',
      'Pay via UPI, Card, or Netbanking.',
      'Receive PNR, Seat/Coach number on SMS/Email.'
    ],
    tips: 'Tatkal booking opens at 10:00 AM (AC classes) and 11:00 AM (Non-AC classes) daily. Speed is essential.'
  },
  scholarship: {
    title: 'Student Scholarship (National Scholarship Portal - NSP)',
    documents: ['Aadhaar Card of student', 'Previous year Marksheet (min 50% marks usually)', 'Income Certificate of family (typically < ₹2.5 Lakhs)', 'Caste Certificate (if applicable)', 'Fee receipt of current year', 'Bank Passbook (showing student name & active account)'],
    steps: [
      'Register student on National Scholarship Portal.',
      'Fill academic details and select matching scholarship scheme.',
      'Upload required documents.',
      'Submit application and get printout.',
      'Submit hard copy to school/college for institution verification.'
    ],
    tips: 'Student bank account must be active, mapped to Aadhaar, and accept Direct Benefit Transfer (DBT).'
  }
};

export async function POST(request) {
  try {
    const tokenCookie = request.cookies.get('auth_token');
    if (!tokenCookie || !verifyToken(tokenCookie.value)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let body;
    try {
      body = await request.json();
    } catch (e) {
      return NextResponse.json({ error: 'Invalid or missing JSON body' }, { status: 400 });
    }

    const { prompt } = body;
    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    const searchStr = prompt.toLowerCase();
    let responseData = null;

    // Search keywords in our knowledge base
    for (const key in aiKnowledgeBase) {
      if (searchStr.includes(key) || key.includes(searchStr)) {
        responseData = aiKnowledgeBase[key];
        break;
      }
    }

    // Default response if no keyword matched
    if (!responseData) {
      // Look for services matching in DB to suggest
      await connectDB();
      const services = await Service.find({ name: { $regex: prompt, $options: 'i' } }).limit(3);
      
      if (services.length > 0) {
        responseData = {
          title: `Guidance for ${services[0].name}`,
          documents: services[0].requiredDocuments.length > 0 
            ? services[0].requiredDocuments 
            : ['Aadhaar Card', 'Photo', 'Identity Proof'],
          steps: [
            `Launch this service from the Quick Service Launcher.`,
            `Check base charges: ₹${services[0].baseCharges} and government fees: ₹${services[0].govtFees}.`,
            `Verify customer document checklist.`,
            `Perform application on the official service portal.`
          ],
          tips: 'Ensure all scanned documents are clean and legible (PDF/JPG formats, size usually under 100-200KB).'
        };
      } else {
        responseData = {
          title: 'DEVSAMP CYBER OS Smart Assistant',
          documents: ['Aadhaar Card', 'PAN Card', 'Photo', 'Mobile Number'],
          steps: [
            'Try asking about specific services like: Passport, PAN, Aadhaar Update, Income Certificate, Domicile, Railway Ticket, or Scholarship.',
            'Type "Passport Docs" or "PAN documents" to fetch guidelines.'
          ],
          tips: 'Keep scanned copies of primary identities (Aadhaar, PAN) handy in the Document Vault for instant operations.'
        };
      }
    }

    return NextResponse.json({ success: true, ...responseData });
  } catch (error) {
    console.error('AI assistant error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
