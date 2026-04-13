
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function calculateDynamicSkillScores(profile: any) {
  const skills = Array.isArray(profile.skills) ? profile.skills : (profile.skills ? JSON.parse(profile.skills) : []);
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
      if (profileText.includes(keyword.toLowerCase())) {
        score += 8;
      }
    });

    if (keywords.includes('dsa') && (gfgRank || hireRankRank)) score += 15;
    
    return Math.min(Math.max(score, 10), 98);
  };

  return {
    dsa: calculateCategoryScore(dsaKeywords, 20),
    backend: calculateCategoryScore(backendKeywords, 15),
    systemDesign: calculateCategoryScore(systemDesignKeywords, 10)
  };
}

async function test() {
  const profile1 = {
    skills: JSON.stringify(['React', 'Tailwind']),
    workHistory: 'Frontend dev working on UI stuff.'
  };

  const profile2 = {
    skills: JSON.stringify(['Node', 'Express', 'Prisma', 'PostgreSQL', 'Docker', 'Kubernetes']),
    workHistory: 'Building scalable microservices and backend APIs.'
  };

  console.log('Profile 1 (Frontend focus):', calculateDynamicSkillScores(profile1));
  console.log('Profile 2 (Backend/SysDesign focus):', calculateDynamicSkillScores(profile2));
}

test();
