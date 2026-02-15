export class Season {
  constructor(
    public readonly id: string,
    public readonly competitionId: string,
    public readonly name: string,
    public readonly startDate: Date,
    public readonly endDate: Date,
    public readonly isActive: boolean,
    public readonly createdAt: Date,
  ) {}

  static create(data: {
    id: string;
    competitionId: string;
    name: string;
    startDate: Date;
    endDate: Date;
  }): Season {
    return new Season(
      data.id,
      data.competitionId,
      data.name,
      data.startDate,
      data.endDate,
      true,
      new Date(),
    );
  }

  static fromPersistence(data: {
    id: string;
    competition_id: string;
    name: string;
    start_date: Date;
    end_date: Date;
    is_active: boolean;
    created_at: Date;
  }): Season {
    return new Season(
      data.id,
      data.competition_id,
      data.name,
      data.start_date,
      data.end_date,
      data.is_active,
      data.created_at,
    );
  }

  toJSON() {
    return {
      id: this.id,
      competitionId: this.competitionId,
      name: this.name,
      startDate: this.startDate,
      endDate: this.endDate,
      isActive: this.isActive,
      createdAt: this.createdAt,
    };
  }
}
