/** Entidad de usuario del sistema */
export class User {
  constructor(
    public readonly id: string,
    public readonly email: string,
    public readonly name: string,
    public readonly passwordHash: string,
    public readonly googleId: string | undefined,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}
}
