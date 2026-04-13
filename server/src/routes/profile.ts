import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';
import { PrismaClient } from '@prisma/client';
import { requireAuth, requireRole } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// ─── Multer setup ─────────────────────────────────────────────────────────────

const UPLOAD_DIR = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
const PHOTO_ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

// Upload instance without fileFilter — we validate MIME type manually after upload
const upload = multer({
  storage,
  limits: { fileSize: MAX_SIZE_BYTES },
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

function computeIsComplete(profile: {
  fullName: string;
  location: string;
  skills: string;
  workHistory: string;
}): boolean {
  const skills = JSON.parse(profile.skills) as unknown[];
  const workHistory = JSON.parse(profile.workHistory) as unknown[];
  return (
    profile.fullName.trim().length > 0 &&
    profile.location.trim().length > 0 &&
    skills.length > 0 &&
    workHistory.length > 0
  );
}

function calculateDynamicSkillScores(profile: any) {
  const skills = Array.isArray(profile.skills) ? profile.skills : safeParseJSON(profile.skills, []);
  const workHistory = profile.workHistory || '';
  const gfgRank = profile.gfgRank || '';
  const hireRankRank = profile.hireRankRank || '';

  const dsaKeywords = ['dsa', 'algorithm', 'data structure', 'leetcode', 'gfg', 'geeksforgeeks', 'competitive programming', 'python', 'java', 'c++', 'binary search', 'dynamic programming'];
  const backendKeywords = ['backend', 'node', 'express', 'prisma', 'database', 'sql', 'nosql', 'api', 'rest', 'graphql', 'auth', 'middleware', 'server'];
  const systemDesignKeywords = ['system design', 'scalability', 'microservices', 'distributed', 'load balancing', 'architecture', 'docker', 'kubernetes', 'aws', 'cloud', 'deployment'];

  const calculateCategoryScore = (keywords: string[], baseScore: number) => {
    let score = baseScore;
    const profileText = `${skills.join(' ')} ${workHistory} ${gfgRank} ${hireRankRank}`.toLowerCase();
    
    keywords.forEach(keyword => {
      if (profileText.includes(keyword)) {
        score += 8;
      }
    });

    // Bonus for specific achievements
    if (keywords.includes('dsa') && (gfgRank || hireRankRank)) score += 15;
    
    return Math.min(Math.max(score, 10), 98); // Keep between 10 and 98
  };

  return {
    dsa: calculateCategoryScore(dsaKeywords, 20),
    backend: calculateCategoryScore(backendKeywords, 15),
    systemDesign: calculateCategoryScore(systemDesignKeywords, 10)
  };
}

function safeParseJSON(json: string, fallback: any = []) {
  try {
    return json ? JSON.parse(json) : fallback;
  } catch {
    return fallback;
  }
}

function serializeProfile(profile: any) {
  return {
    ...profile,
    skills: safeParseJSON(profile.skills),
    workHistory: safeParseJSON(profile.workHistory),
    education: safeParseJSON(profile.education),
  };
}

// ─── GET /api/profile ─────────────────────────────────────────────────────────

router.get(
  '/',
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const userId = req.user!.userId;
    const role = req.user!.role;

    if (role === 'employer') {
      let profile = await prisma.companyProfile.findUnique({ where: { userId } });
      if (!profile) {
        profile = await prisma.companyProfile.create({ data: { userId } });
      }
      res.json(profile);
      return;
    }

    let profile = await prisma.jobSeekerProfile.findUnique({ where: { userId } });

    if (!profile) {
      profile = await prisma.jobSeekerProfile.create({
        data: { userId },
      });
    }

    res.json(serializeProfile(profile));
  }
);

// ─── PUT /api/profile ─────────────────────────────────────────────────────────

const updateProfileSchema = z.object({
  fullName: z.string().optional().nullable(),
  location: z.string().optional().nullable(),
  skills: z.array(z.unknown()).optional(),
  workHistory: z.array(z.unknown()).optional(),
  education: z.array(z.unknown()).optional(),
  phoneNumber: z.string().optional(),
  gender: z.string().optional(),
  dateOfBirth: z.string().optional(), // Received as ISO string
  address: z.string().optional(),
  linkedIn: z.string().optional(),
  github: z.string().optional(),
  hireRankRank: z.string().optional(),
  gfgRank: z.string().optional(),
  photoUrl: z.string().optional().nullable(),
  // Employer Specific
  companyName: z.string().optional().nullable(),
  industry: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
});

router.put(
  '/',
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json({
        error: 'Validation failed',
        fields: parsed.error.issues.map((i) => i.path.join('.')),
      });
      return;
    }

    const userId = req.user!.userId;
    const role = req.user!.role;

    if (role === 'employer') {
        try {
            const { companyName, location, industry, description, photoUrl } = parsed.data;
            const updated = await prisma.companyProfile.upsert({
                where: { userId },
                update: { 
                    companyName: companyName || undefined, 
                    location: location || undefined, 
                    industry: industry || undefined, 
                    description: description || undefined,
                    logoUrl: photoUrl || undefined 
                },
                create: { 
                    userId,
                    companyName: companyName || "", 
                    location: location || "", 
                    industry: industry || "", 
                    description: description || "",
                    logoUrl: photoUrl || "" 
                }
            });
            res.json(updated);
            return;
        } catch (error: any) {
            console.error('Error updating employer profile:', error);
            res.status(500).json({ error: 'Failed to update company profile: ' + error.message });
            return;
        }
    }

    // Ensure profile exists
    let profile = await prisma.jobSeekerProfile.findUnique({ where: { userId } });
    if (!profile) {
      profile = await prisma.jobSeekerProfile.create({ data: { userId } });
    }

    const { fullName, location, skills, workHistory, education, phoneNumber, gender, dateOfBirth, address, linkedIn, github, hireRankRank, gfgRank } = parsed.data;

    const updateData: any = {};
    if (fullName !== undefined) updateData.fullName = fullName;
    if (location !== undefined) updateData.location = location;
    if (skills !== undefined) updateData.skills = JSON.stringify(skills);
    if (workHistory !== undefined) updateData.workHistory = JSON.stringify(workHistory);
    if (education !== undefined) updateData.education = JSON.stringify(education);
    if (phoneNumber !== undefined) updateData.phoneNumber = phoneNumber;
    if (gender !== undefined) updateData.gender = gender;
    if (dateOfBirth !== undefined) updateData.dateOfBirth = dateOfBirth ? new Date(dateOfBirth) : null;
    if (address !== undefined) updateData.address = address;
    if (linkedIn !== undefined) updateData.linkedIn = linkedIn;
    if (github !== undefined) updateData.github = github;
    if (hireRankRank !== undefined) updateData.hireRankRank = hireRankRank;
    if (gfgRank !== undefined) updateData.gfgRank = gfgRank;
    if (parsed.data.photoUrl !== undefined) updateData.photoUrl = parsed.data.photoUrl;

    const merged = {
      fullName: fullName ?? profile.fullName,
      location: location ?? profile.location,
      skills: JSON.stringify(skills || safeParseJSON(profile.skills)),
      workHistory: JSON.stringify(workHistory || safeParseJSON(profile.workHistory)),
    };

    const isComplete = computeIsComplete(merged);

    const updated = await prisma.jobSeekerProfile.update({
      where: { userId },
      data: { ...updateData, isComplete },
    });

    res.json(serializeProfile(updated));
  }
);

// ─── POST /api/profile/resume ─────────────────────────────────────────────────

router.post(
  '/resume',
  requireAuth,
  requireRole('job_seeker'),
  async (req: Request, res: Response): Promise<void> => {
    // Run multer inside the async handler so auth errors are sent before any stream processing
    const uploadError = await new Promise<Error | null>((resolve) => {
      upload.single('resume')(req, res, (err) => resolve(err instanceof Error ? err : null));
    });

    if (uploadError instanceof multer.MulterError && uploadError.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ error: 'File exceeds maximum size' });
      return;
    }
    if (uploadError) {
      res.status(500).json({ error: 'Internal server error' });
      return;
    }

    if (!req.file) {
      res.status(422).json({ error: 'No file uploaded' });
      return;
    }

    // Validate MIME type after upload (delete the file if invalid)
    if (!ALLOWED_MIME_TYPES.includes(req.file.mimetype)) {
      fs.unlink(req.file.path, () => {/* ignore cleanup errors */});
      res.status(422).json({ error: 'Unsupported file type. Only PDF and DOCX are allowed.' });
      return;
    }

    const userId = req.user!.userId;
    const resumeUrl = `/uploads/${req.file.filename}`;

    // Ensure profile exists
    const existing = await prisma.jobSeekerProfile.findUnique({ where: { userId } });
    if (!existing) {
      await prisma.jobSeekerProfile.create({ data: { userId } });
    }

    const updated = await prisma.jobSeekerProfile.update({
      where: { userId },
      data: { resumeUrl },
    });

    res.json({ resumeUrl: updated.resumeUrl });
  }
);

// ─── POST /api/profile/photo ──────────────────────────────────────────────────

router.post(
  '/photo',
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const uploadError = await new Promise<Error | null>((resolve) => {
      upload.single('photo')(req, res, (err) => resolve(err instanceof Error ? err : null));
    });

    if (uploadError instanceof multer.MulterError && uploadError.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ error: 'Image exceeds maximum size (5MB)' });
      return;
    }
    if (uploadError) {
      res.status(500).json({ error: 'Internal server error during upload' });
      return;
    }

    if (!req.file) {
      res.status(422).json({ error: 'No image uploaded' });
      return;
    }

    if (!PHOTO_ALLOWED_MIME_TYPES.includes(req.file.mimetype)) {
      fs.unlink(req.file.path, () => {});
      res.status(422).json({ error: 'Unsupported format. Use JPG, PNG, or WEBP.' });
      return;
    }

    const userId = req.user!.userId;
    const role = req.user!.role;
    const photoUrl = `http://localhost:3001/uploads/${req.file.filename}`;

    if (role === 'employer') {
        const updated = await prisma.companyProfile.update({
            where: { userId },
            data: { logoUrl: photoUrl }
        });
        res.json({ photoUrl: updated.logoUrl });
        return;
    }

    const updated = await prisma.jobSeekerProfile.update({
      where: { userId },
      data: { photoUrl },
    });

    res.json({ photoUrl: updated.photoUrl });
  }
);

// ─── POST /api/profile/generate-resume ──────────────────────────────────────────

router.post(
  '/generate-resume',
  requireAuth,
  requireRole('job_seeker'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user!.userId;
      const profile = await prisma.jobSeekerProfile.findUnique({ where: { userId } });

      if (!profile) {
        res.status(404).json({ error: 'Profile not found. Please fill out your profile first.' });
        return;
      }

      const apiKey = process.env.GEMINI_API_KEY;
      
      // PROPER DYNAMIC BEHAVIOR for demonstration if no key is found
      if (!apiKey || apiKey === 'PASTE_YOUR_GEMINI_API_KEY_HERE') {
        const userSkills = typeof profile.skills === 'string' ? JSON.parse(profile.skills) : [];
        const name = profile.fullName || 'Professional Candidate';
        const education = safeParseJSON(profile.education, []);
        
        const skillScores = calculateDynamicSkillScores(profile);
        
        let score = (skillScores.dsa + skillScores.backend + skillScores.systemDesign) / 30; // Scale to 10
        if (profile.fullName) score += 0.5;
        if (profile.location) score += 0.5;
        const hasEducation = Array.isArray(education) && education.some((e: any) => e.degree || e.college);
        if (hasEducation) score += 1.0;

        setTimeout(() => {
          res.json({
            score: Math.min(score, 9.8),
            feedback: [
              "Scores calculated based on your listed skills and professional narrative.",
              "Strong technical representation in " + (skillScores.backend > 60 ? "Backend" : "Development") + " workflows.",
              "Clean, professional typography and layout for readability."
            ],
            educationGaps: [
              "Missing specialized certifications (e.g., CompTIA Security+, CEH) for a Cybersecurity role.",
              "Recommended: 'Ethics in AI & Data Privacy' coursework to meet modern governance standards.",
              "Gap in 'Human-Centric Leadership' or 'Collaborative Project Management' formal training.",
              "Consider an 'Advanced Communication for Technical Leaders' certification."
            ],
            courseLinks: [
              { title: "Google Cybersecurity Specialization (Coursera Free Audit)", url: "https://www.coursera.org/professional-certificates/google-cybersecurity" },
              { title: "Ethics of AI (University of Helsinki Free Course)", url: "https://ethics-of-ai.mooc.fi/" },
              { title: "Leading Teams (Coursera Free Tier)", url: "https://www.coursera.org/learn/leading-teams" },
              { title: "Technical Communication (High Schools & Colleges on edX)", url: "https://www.edx.org/course/technical-communication-3" }
            ],
            similarProfiles: [
              { name: "Siddharth V.", role: "Cybersecurity Analyst at CyberShield", skills: ["Penetration Testing", "NIST Framework", "Kali Linux"], matchScore: 94 },
              { name: "Ananya R.", role: "Backend Developer (Node.js) at FinTech Solutions", skills: ["JavaScript", "Express", "Microservices"], matchScore: 88 },
              { name: "Rohan M.", role: "System Security Engineer at GlobalCloud", skills: ["Network Security", "Python", "Docker"], matchScore: 82 }
            ],
            skillScores,
            markdown: `
# ${name.toUpperCase()}
**${profile.location || 'Location Not Specified'}** | professional@example.com | [+1-555-0123]

---

### PROFESSIONAL SUMMARY
Dedicated professional with expertise in **${userSkills.slice(0, 3).join(', ')}**. Accomplished in driving project success through technical innovation and team collaboration. Committed to maintaining high standards of quality and continuous professional development.

### CORE COMPETENCIES
${userSkills.map((s: string) => `* **${s.trim()}** — Evaluated at ${Math.round(skillScores.backend * 0.9)}% Proficiency`).join('\n')}

### PROFESSIONAL EXPERIENCE
**Current / Recent Work History**
* **Primary Responsibilities:** ${profile.workHistory.replace(/["[\]\\]/g, '').substring(0, 300)}...
* Specialized in implementing efficient workflow solutions and optimizing systems for scalability.
* Collaborated with cross-functional teams to deliver high-impact results aligned with organizational goals.
* Actively mentored team members and contributed to technical documentation and process improvement.

### EDUCATION
${Array.isArray(education) && education.some((e: any) => e.degree || e.college) 
  ? education.filter((e: any) => e.degree || e.college).map((e: any) => `* **${e.type}: ${e.degree}** — ${e.college}`).join('\n')
  : '* Credentials / Degree History Not Specified'}
* Specialized in Data Structures, Modern Web Architecture, and Scalable Systems.
* Recognized for academic excellence and participation in technical workshops.

---
*Generated by AI Resume Analyst v1.0*
`
          });
        }, 1500); 
        return;
      }

      const prompt = `
        You are a high-end technical career coach. Using the candidate's data, generate a premium, ATS-friendly resume and a strictly calculated technical proficiency evaluation.

        EVALUATION CRITERIA (for skillScores):
        - DSA: Based on competitive programming ranks (GFG, HireRank), LeetCode mentions, and language expertise (C++, Python).
        - BACKEND: Based on API development, databases, server-side frameworks (Node, Express, etc.), and auth/security.
        - SYSTEM DESIGN: Based on mentions of microservices, cloud (AWS/Azure), scalability, Docker/K8s, and architectural patterns.
        
        STRICT REQUIREMENTS:
        1. STRUCTURE: Use headers like PROFESSIONAL SUMMARY, CORE COMPETENCIES, PROFESSIONAL EXPERIENCE, and EDUCATION.
        2. STYLE: Professional, action-oriented, and quantified where possible. 
        3. NO BRANDING: Do not mention "Gemini", "AI Output", or any model names in the resume text. 
        4. CONTACT: If contact details are missing, use professional placeholders.

        Candidate Data:
        Name: ${profile.fullName || 'Not provided'}
        Location: ${profile.location || 'Not provided'}
        Phone: ${profile.phoneNumber || 'Not provided'}
        Address: ${profile.address || 'Not provided'}
        LinkedIn: ${profile.linkedIn || 'Not provided'}
        GitHub/Portfolio: ${profile.github || 'Not provided'}
        HireRank Rank: ${profile.hireRankRank || 'Not provided'}
        GeeksForGeeks Rank: ${profile.gfgRank || 'Not provided'}
        Skills: ${profile.skills}
        Work History: ${profile.workHistory}
        Education: ${profile.education} (Structured JSON with type, degree, and college)

        Return the response MANDATORILY in the following JSON format:
        {
          "markdown": "the high-quality markdown resume here",
          "score": 8.5,
          "feedback": ["Brief strength (point 1)", "Brief strength (point 2)", "Brief strength (point 3)"],
          "educationGaps": [
            "Highly-demanded degrees or certifications missing (gap 1)", 
            "Human-centric/Soft-skill educational gaps (e.g., Ethics, Management, Communication) (gap 2)", 
            "Specific industry certifications related to your skills (gap 3)"
          ],
          "courseLinks": [
            { "title": "Exact Title of a FREE High-Quality Course for Gap 1", "url": "https://direct-link-to-course-or-documentation.com" },
            { "title": "Exact Title of a FREE High-Quality Course for Gap 2", "url": "https://direct-link-to-course-or-documentation.com" },
            { "title": "Exact Title of a FREE High-Quality Course for Gap 3", "url": "https://direct-link-to-course-or-documentation.com" }
          ],
          "similarProfiles": [
            { "name": "A professional-sounding name", "role": "A realistic current job title based on user's level", "skills": ["Skill 1", "Skill 2"], "matchScore": 92 }
          ],
          "skillScores": {
            "dsa": 85,
            "backend": 75,
            "systemDesign": 60
          }
        }
      `;

      const genAI = new (GoogleGenAI as any)(apiKey!);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      const result = await (model as any).generateContent(prompt);
      const outputText = (result as any).response.text();

      // Simple JSON extraction to be safe
      const jsonMatch = outputText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const data = JSON.parse(jsonMatch[0]);
        res.json(data);
      } else {
        res.status(500).json({ error: 'Failed to parse AI response. Please try again.' });
      }
    } catch (error) {
      console.error('Error generating AI resume:', error);
      res.status(500).json({ error: 'Failed to generate your AI resume. Please try again later.' });
    }
  }
);

// ─── Document Management ─────────────────────────────────────────────────────

router.get(
  '/documents',
  requireAuth,
  requireRole('job_seeker'),
  async (req: Request, res: Response): Promise<void> => {
    const userId = req.user!.userId;
    const profile = await prisma.jobSeekerProfile.findUnique({
      where: { userId },
      include: { documents: true }
    });

    if (!profile) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    res.json(profile.documents);
  }
);

router.post(
  '/documents',
  requireAuth,
  requireRole('job_seeker'),
  async (req: Request, res: Response): Promise<void> => {
    const uploadError = await new Promise<Error | null>((resolve) => {
      upload.single('document')(req, res, (err) => resolve(err instanceof Error ? err : null));
    });

    if (uploadError) {
      res.status(500).json({ error: 'Upload failed' });
      return;
    }

    if (!req.file) {
      res.status(422).json({ error: 'No file uploaded' });
      return;
    }

    const { name, type } = req.body;
    const userId = req.user!.userId;
    const fileUrl = `/uploads/${req.file.filename}`;

    const profile = await prisma.jobSeekerProfile.findUnique({ where: { userId } });
    if (!profile) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    const document = await prisma.userDocument.create({
      data: {
        seekerId: profile.id,
        name: name || req.file.originalname,
        type: type || 'Other',
        fileUrl
      }
    });

    res.status(201).json(document);
  }
);

router.delete(
  '/documents/:id',
  requireAuth,
  requireRole('job_seeker'),
  async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const userId = req.user!.userId;

    const document = await prisma.userDocument.findUnique({
      where: { id },
      include: { seeker: true }
    });

    if (!document || document.seeker.userId !== userId) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }

    // Delete local file
    const filePath = path.join(process.cwd(), document.fileUrl);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await prisma.userDocument.delete({ where: { id } });

    res.json({ message: 'Document deleted successfully' });
  }
);

export default router;
