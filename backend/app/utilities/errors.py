from fastapi import HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


class AppError(HTTPException):
    def __init__(
        self,
        status_code: int,
        message: str,
        field_errors: dict[str, str] | None = None,
    ):
        detail: dict = {"message": message}
        if field_errors:
            detail["field_errors"] = field_errors
        super().__init__(status_code=status_code, detail=detail)


async def app_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
    if isinstance(exc.detail, dict) and "message" in exc.detail:
        return JSONResponse(status_code=exc.status_code, content=exc.detail)
    return JSONResponse(
        status_code=exc.status_code,
        content={"message": str(exc.detail)},
    )


async def validation_exception_handler(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    field_errors: dict[str, str] = {}
    for err in exc.errors():
        loc = err.get("loc", ())
        field_name = str(loc[-1]) if loc else "form"
        msg = err.get("msg", "Invalid value.")
        if msg.startswith("Value error, "):
            msg = msg.replace("Value error, ", "", 1)
        field_errors[field_name] = msg

    first_msg = next(iter(field_errors.values()), "Please check the highlighted fields.")
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "message": first_msg,
            "field_errors": field_errors,
        },
    )
