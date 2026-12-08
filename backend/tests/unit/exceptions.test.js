import {
  Exceptions,
  EntityNotFound,
  ForbiddenError,
  UnauthorizedError,
  EmailAlreadyExists,
  ProductAlreadyExists,
  BusinessRuleError,
} from "../../src/exceptions/Exceptions.js";

describe("Exceptions", () => {
  it("usa status 400 por padrão", () => {
    const err = new Exceptions("falhou");
    expect(err).toBeInstanceOf(Error);
    expect(err.message).toBe("falhou");
    expect(err.status).toBe(400);
    expect(err.name).toBe("Exceptions");
  });

  it.each([
    [EntityNotFound, 404],
    [ForbiddenError, 403],
    [UnauthorizedError, 401],
    [EmailAlreadyExists, 409],
    [ProductAlreadyExists, 409],
    [BusinessRuleError, 422],
  ])("%p tem status %i e nome da classe", (ErrorClass, status) => {
    const err = new ErrorClass("msg");
    expect(err).toBeInstanceOf(Exceptions);
    expect(err.status).toBe(status);
    expect(err.name).toBe(ErrorClass.name);
    expect(err.message).toBe("msg");
  });
});
