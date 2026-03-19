import { RuleCategory } from '@prisma/client';

export class ScoringRule {
  constructor(
    public readonly id: string,
    public readonly sportId: string | null,
    public readonly key: string,
    public readonly label: string,
    public readonly description: string | null,
    public readonly category: RuleCategory,
    public readonly defaultPoints: number,
    public readonly evaluator: string,
    public readonly isDefault: boolean,
    public readonly createdAt: Date,
  ) {}

  static fromPersistence(data: {
    id: string;
    sport_slug: string | null;
    key: string;
    label: string;
    description: string | null;
    category: RuleCategory;
    default_points: number;
    evaluator: string;
    is_default: boolean;
    created_at: Date;
  }): ScoringRule {
    return new ScoringRule(
      data.id,
      data.sport_slug,
      data.key,
      data.label,
      data.description,
      data.category,
      data.default_points,
      data.evaluator,
      data.is_default,
      data.created_at,
    );
  }

  toJSON() {
    return {
      id: this.id,
      sportId: this.sportId,
      key: this.key,
      label: this.label,
      description: this.description,
      category: this.category,
      defaultPoints: this.defaultPoints,
      evaluator: this.evaluator,
      isDefault: this.isDefault,
      createdAt: this.createdAt,
    };
  }
}
