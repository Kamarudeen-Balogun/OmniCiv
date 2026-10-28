"""Validation failures must remain useful, strict JSON responses on both routes."""
import json

from pydantic import BaseModel, Field, model_validator
import pytest

from omniciv_compute.core.registry import Module


class PositiveInput(BaseModel):
    value: float = Field(allow_inf_nan=False)

    @model_validator(mode="after")
    def positive(self):
        if self.value <= 0:
            raise ValueError("value must be positive")
        return self


@pytest.mark.parametrize("operation", ["validate", "run"])
@pytest.mark.parametrize("bad_value", [-1, float("nan"), float("inf")])
def test_validation_error_is_json_serializable(operation, bad_value):
    def never_run(*args):
        pytest.fail("invalid inputs must not reach the compute function")

    module = Module("test", "0.1.0", "test", PositiveInput, never_run, [], [])
    out = getattr(module, operation)({"value": bad_value})
    wire = json.loads(json.dumps(out, allow_nan=False))
    assert wire["errors"][0]["msg"]
    if operation == "validate":
        assert wire["valid"] is False
    else:
        assert wire["status"] == "validation_error"
