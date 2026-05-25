import { RuleCategory } from '@prisma/client';

export class ScoringRule {
  constructor(
    public readonly id: string,
    public readonly sportSlug: string | null,
    public readonly key: string,
    public readonly label: string,
    public readonly description: string | null,
    public readonly category: RuleCategory,
    public readonly defaultPoints: number,
    public readonly minPoints: number,
    public readonly maxPoints: number,
    public readonly evaluator: string,
    public readonly evaluatorConfig: Record<string, unknown> | null,
    public readonly requiresInput: boolean,
    public readonly inputType: string | null,
    public readonly isDefault: boolean,
    public readonly isEnabled: boolean,
    public readonly displayOrder: number,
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
    min_points: number;
    max_points: number;
    evaluator: string;
    evaluator_config: unknown;
    requires_input: boolean;
    input_type: string | null;
    is_default: boolean;
    is_enabled: boolean;
    display_order: number;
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
      data.min_points,
      data.max_points,
      data.evaluator,
      data.evaluator_config as Record<string, unknown> | null,
      data.requires_input,
      data.input_type,
      data.is_default,
      data.is_enabled,
      data.display_order,
      data.created_at,
    );
  }

  toJSON() {
    return {
      id: this.id,
      sportSlug: this.sportSlug,
      key: this.key,
      label: this.label,
      description: this.description,
      category: this.category,
      defaultPoints: this.defaultPoints,
      minPoints: this.minPoints,
      maxPoints: this.maxPoints,
      evaluator: this.evaluator,
      evaluatorConfig: this.evaluatorConfig,
      requiresInput: this.requiresInput,
      inputType: this.inputType,
      isDefault: this.isDefault,
      isEnabled: this.isEnabled,
      displayOrder: this.displayOrder,
    };
  }
}
