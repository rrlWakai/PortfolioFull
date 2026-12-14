export interface Certificate {
  id: string
  title: string
  issuer: string
  issueDate?: string
  category?: string
  image?: string
  credentialId?: string
  credentialUrl?: string
  description?: string
}

import dataAnalyticsEssentials from '../assets/certificates/DataAnalyticsEssentials.png'
import dataScienceEssentialsWithPython from '../assets/certificates/DataScienceEssentialswithPython.png'
import enterpriseDesignThinkingPractitioner from '../assets/certificates/EnterpriseDesignThinkingPractitioner.png'
import ethicalHacker from '../assets/certificates/EthicalHacker.png'
import freeCodeCamp from '../assets/certificates/FreeCodeCamp.png'
import html5ApplicationDevelopment from '../assets/certificates/HTML5 Application Development.png'

export const certificates: Certificate[] = [
  {
    id: 'data-analytics-essentials',
    title: 'Data Analytics Essentials',
    issuer: 'Cisco Networking Academy',
    issueDate: '2025-12-15',
    category: 'Data',
    image: dataAnalyticsEssentials,
    description: 'Course completion credential covering data analysis processes, data types, statistics, Excel, SQL, Tableau, and project portfolio work.',
  },
  {
    id: 'data-science-essentials-with-python',
    title: 'Data Science Essentials with Python',
    issuer: 'Cisco Networking Academy',
    issueDate: '2025-10-31',
    category: 'Data Science',
    image: dataScienceEssentialsWithPython,
    description: 'Course completion credential covering Python, pandas, data preparation, Matplotlib, charting, linear models, and hypothesis testing.',
  },
  {
    id: 'enterprise-design-thinking-practitioner',
    title: 'Enterprise Design Thinking Practitioner',
    issuer: 'IBM SkillsBuild',
    issueDate: '2026-11-16',
    category: 'Design',
    image: enterpriseDesignThinkingPractitioner,
    credentialUrl: 'https://www.credly.com/go/2rnWiyW2y',
    description: 'IBM SkillsBuild credential for enterprise design thinking practitioner activities.',
  },
  {
    id: 'ethical-hacker',
    title: 'Ethical Hacker',
    issuer: 'Cisco Networking Academy',
    issueDate: '2026-10-04',
    category: 'Cybersecurity',
    image: ethicalHacker,
    description: 'Course completion credential covering ethical hacking methodologies, vulnerability discovery, social engineering, cloud and IoT security, exploitation, and penetration testing reports.',
  },
  {
    id: 'back-end-development-and-apis',
    title: 'Back End Development and APIs',
    issuer: 'freeCodeCamp',
    issueDate: '2026-11-22',
    category: 'Development',
    image: freeCodeCamp,
    credentialUrl: 'https://www.freecodecamp.org/certification/rhenrhenlumbo/back-end-development-and-apis-v9',
    description: 'FreeCodeCamp Developer Certification representing approximately 300 hours of back-end development and API work.',
  },
  {
    id: 'html5-application-development',
    title: 'HTML5 Application Development',
    issuer: 'Pearson IT Specialist (Certiport)',
    issueDate: '2026-11-11',
    category: 'Web Development',
    image: html5ApplicationDevelopment,
    credentialId: 'a1ru-s4NJ',
    description: 'IT Specialist certification for HTML5 application development.',
  },
]
