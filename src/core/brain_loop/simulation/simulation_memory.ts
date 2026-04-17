import { v4 as uuidv4 } from 'uuid';
import { SimulationRecord } from './types';
import { knowledgeMemory } from '../../../storage/knowledge_memory.ts';

/**
 * SimulationMemory - Stores simulation results and learns from past simulations.
 * Maintains simulation history for future learning and performance evaluation.
 */
export class SimulationMemory {
  private localHistory: SimulationRecord[] = [];
  private recordedCount = 0;
  private learningMetrics: any = {
    predictionAccuracies: [],
    strategySuccessRates: {},
    scenarioProbabilityUpdates: {},
  };

  /**
   * Store a simulation result in memory.
   */
  public storeSimulationResult(
    simulationId: string,
    worldState: Record<string, any>,
    strategiesTested: string[],
    bestStrategy: string,
    predictedOutcome: any
  ): string {
    const record: SimulationRecord = {
      recordId: uuidv4(),
      simulationId,
      timestamp: new Date().toISOString(),
      worldStateSnapshot: JSON.parse(JSON.stringify(worldState)),
      strategiesTested,
      bestStrategy,
      predictedOutcome,
      predictionAccuracy: 0.0,
      learningInsights: [],
    };

    // Store locally
    this.localHistory.push(record);
    this.recordedCount++;

    // Persist for learning
    this.persistSimulationResult(record);

    return record.recordId;
  }

  /**
   * Record the actual outcome after execution to enable learning.
   */
  public recordActualOutcome(recordId: string, actualOutcome: Record<string, any>): void {
    const record = this.localHistory.find(r => r.recordId === recordId);
    if (!record) return;

    record.actualOutcome = actualOutcome;

    // Calculate accuracy
    if (record.predictedOutcome) {
      const accuracy = this.calculateAccuracy(record.predictedOutcome, actualOutcome);
      record.predictionAccuracy = accuracy;
      this.learningMetrics.predictionAccuracies.push(accuracy);

      // Generate insights
      record.learningInsights = this.generateInsights(record.predictedOutcome, actualOutcome, accuracy);
      
      // Update memory with feedback
      this.persistActualOutcome(record);
    }
  }

  /**
   * Get historical performance baseline for a strategy.
   */
  public getStrategyPerformanceBaseline(strategyId: string): any {
    const relevant = this.localHistory.filter(r => 
      r.strategiesTested.includes(strategyId) || r.bestStrategy === strategyId
    );

    if (relevant.length === 0) {
      return { strategyId, sampleSize: 0, avgSuccessRate: 0.5, avgAccuracy: 0.0 };
    }

    const successes = relevant.filter(r => r.actualOutcome?.success === true).length;
    const accuracies = relevant.filter(r => r.predictionAccuracy > 0).map(r => r.predictionAccuracy);

    return {
      strategyId,
      sampleSize: relevant.length,
      avgSuccessRate: successes / relevant.length,
      avgAccuracy: accuracies.length > 0 ? accuracies.reduce((a, b) => a + b, 0) / accuracies.length : 0.0,
      lastSeen: relevant[relevant.length - 1].timestamp,
    };
  }

  private calculateAccuracy(predicted: any, actual: any): number {
    const predSuccess = predicted.successRate || 0.5;
    const actualSuccess = actual.success ? 1.0 : 0.0;
    const successError = Math.abs(predSuccess - actualSuccess);

    const predValue = predicted.avgOutcomeValue || 0.0;
    const actualValue = actual.outcomeValue || 0.0;
    const maxValue = Math.max(Math.abs(predValue), Math.abs(actualValue), 1.0);
    const valueError = Math.abs(predValue - actualValue) / maxValue;

    const combinedError = (successError + valueError) / 2.0;
    return Math.max(0.0, 1.0 - combinedError);
  }

  private generateInsights(predicted: any, actual: any, accuracy: number): string[] {
    const insights: string[] = [];
    
    if (accuracy > 0.8) insights.push('Prediction was highly accurate');
    else if (accuracy < 0.5) insights.push('Significant delta between prediction and reality');

    const predSuccess = (predicted.successRate || 0.5) > 0.5;
    if (predSuccess !== actual.success) {
      insights.push(`Outcome flip: predicted ${predSuccess ? 'SUCCESS' : 'FAILURE'}, got ${actual.success ? 'SUCCESS' : 'FAILURE'}`);
    }

    return insights;
  }

  /**
   * Diagnostics for the memory system.
   */
  public getDiagnostics(): any {
    return {
      totalRecords: this.recordedCount,
      localHistorySize: this.localHistory.length,
      averageAccuracy: this.learningMetrics.predictionAccuracies.length > 0 
        ? this.learningMetrics.predictionAccuracies.reduce((a: any, b: any) => a + b, 0) / this.learningMetrics.predictionAccuracies.length 
        : 0,
    };
  }

  private async persistSimulationResult(record: SimulationRecord): Promise<void> {
    await knowledgeMemory.store({
      content: `Simulation planned: ${record.simulationId}. Test strategies: ${record.strategiesTested.join(', ')}. Best predicted: ${record.bestStrategy}. Predicted Success: ${record.predictedOutcome?.overallSuccessRate}`,
      domain: 'agent',
      importance: 0.3,
      tags: ['simulation', 'planning'],
      source: 'simulation_engine',
      metadata: { recordId: record.recordId, simulationId: record.simulationId }
    });
  }

  private async persistActualOutcome(record: SimulationRecord): Promise<void> {
    await knowledgeMemory.store({
      content: `Simulation Feedback: ${record.simulationId}. Accuracy: ${record.predictionAccuracy?.toFixed(2)}. Insights: ${record.learningInsights.join('; ')}`,
      domain: 'agent',
      importance: 0.5,
      tags: ['simulation', 'feedback', 'learning'],
      source: 'simulation_engine',
      metadata: { recordId: record.recordId, simulationId: record.simulationId, accuracy: record.predictionAccuracy }
    });
  }
}
