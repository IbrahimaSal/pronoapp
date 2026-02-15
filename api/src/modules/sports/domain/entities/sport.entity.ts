export class Sport {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly slug: string,
    public readonly icon: string | null,
    public readonly createdAt: Date,
  ) {}

  static create(data: {
    id: string;
    name: string;
    slug: string;
    icon?: string;
  }): Sport {
    return new Sport(data.id, data.name, data.slug, data.icon ?? null, new Date());
  }

  static fromPersistence(data: {
    id: string;
    name: string;
    slug: string;
    icon: string | null;
    created_at: Date;
  }): Sport {
    return new Sport(data.id, data.name, data.slug, data.icon, data.created_at);
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      slug: this.slug,
      icon: this.icon,
      createdAt: this.createdAt,
    };
  }
}
