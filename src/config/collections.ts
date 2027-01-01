export interface SubjectCollectionConfig {
  slug: string;
  collection: string;
  name: string;
  nameHi: string;
  description: string;
  order: number;
}

export const SUBJECT_COLLECTIONS: SubjectCollectionConfig[] = [
  {
    slug: 'basic-maths',
    collection: 'basic-maths',
    name: 'Basic Maths',
    nameHi: 'बेसिक गणित',
    description: 'Topic-wise Quantitative Aptitude practice questions (25 topics).',
    order: 1,
  },
  {
    slug: 'general-knowledge',
    collection: 'general_knowledge',
    name: 'General Knowledge',
    nameHi: 'सामान्य ज्ञान',
    description: 'General Studies & Indian Polity/History/Geography MCQs.',
    order: 2,
  },
  {
    slug: 'general-english',
    collection: 'general_english',
    name: 'General English',
    nameHi: 'सामान्य अंग्रेजी',
    description: 'Grammar, Vocabulary, and Comprehension MCQs.',
    order: 3,
  },
  {
    slug: 'quantitative-aptitude',
    collection: 'quantitative_aptitude',
    name: 'Quantitative Aptitude',
    nameHi: 'संख्यात्मक अभियोग्यता',
    description: 'Exam-level Quantitative Aptitude & Percentage MCQs.',
    order: 4,
  },
  {
    slug: 'general-agriculture',
    collection: 'general_agriculture',
    name: 'General Agriculture',
    nameHi: 'सामान्य कृषि विज्ञान',
    description: 'Soil Science, Agronomy, and Crop Production MCQs.',
    order: 5,
  },
];

export function findSubjectConfig(slug: string): SubjectCollectionConfig | undefined {
  return SUBJECT_COLLECTIONS.find((s) => s.slug === slug.toLowerCase());
}
