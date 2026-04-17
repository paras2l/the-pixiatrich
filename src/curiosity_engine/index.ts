// Curiosity Engine package for PIXI autonomous research (TypeScript version)
// Exports all main classes and types for the curiosity engine pipeline

export { CuriosityCore } from './curiosity_core';
export { CuriosityCycleResult, CuriosityPolicy } from './curiosity_core';
export { KnowledgeGap, KnowledgeGapDetector, KnowledgeGapReport } from './knowledge_gap_detector';
export { QuestionGenerator, QuestionGenerationReport, ResearchQuestion } from './question_generator';
export { ResearchAgent, ResearchBatch, ResearchHit, SourceVerifier } from './research_agent';
export { KnowledgeSummarizer, SummaryBatch, SummaryRecord } from './knowledge_summarizer';
export { LearningMemoryUpdater, UpdateBatch, UpdateRecord } from './learning_memory_updater';

