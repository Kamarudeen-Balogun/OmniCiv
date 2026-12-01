"""Input schema for `custom.formula` — an author-defined calculation.

The author supplies named inputs (value + unit), a sequence of steps (each a
single expression over the inputs and earlier steps, with a declared result
unit), and optional boolean checks. The module evaluates the steps in order
with pint quantities, so a dimensionally wrong formula fails loudly instead
of producing a wrong number — exactly the same unit-safety contract as every
other module. Expressions are evaluated by a whitelisted AST walker (see
modules/general/custom_formula.py), never by eval().

Limits keep a definition reviewable on a phone and the evaluation bounded:
20 inputs, 30 steps, 10 checks, expressions ≤ 500 characters.
"""
from __future__ import annotations

import re

from pydantic import BaseModel, Field, field_validator

_KEY_RE = re.compile(r"^[A-Za-z][A-Za-z0-9_]*$")


class CustomInput(BaseModel):
    key: str = Field(description="Variable name, e.g. w")
    label: str = Field(description="Human label, e.g. Uniform load")
    value: float = Field(description="Numeric value in `unit`")
    unit: str = Field(description="pint unit, e.g. kN/m — empty for dimensionless")

    @field_validator("key")
    @classmethod
    def key_shape(cls, v: str) -> str:
        if not _KEY_RE.match(v):
            raise ValueError("key must start with a letter and contain only letters, digits and _")
        return v

    @field_validator("label")
    @classmethod
    def label_non_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("label must not be empty")
        return v


class CustomStep(BaseModel):
    key: str = Field(description="Result name, e.g. M")
    label: str = Field(description="Human label, e.g. Maximum moment")
    expression: str = Field(description="Arithmetic over inputs + earlier steps, e.g. w * L ** 2 / 8")
    unit: str = Field(description="Declared result unit, e.g. kN*m — empty for dimensionless")

    @field_validator("key")
    @classmethod
    def key_shape(cls, v: str) -> str:
        if not _KEY_RE.match(v):
            raise ValueError("key must start with a letter and contain only letters, digits and _")
        return v

    @field_validator("label")
    @classmethod
    def label_non_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("label must not be empty")
        return v

    @field_validator("expression")
    @classmethod
    def expression_shape(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("expression must not be empty")
        if len(v) > 500:
            raise ValueError("expression must be at most 500 characters")
        return v


class CustomCheck(BaseModel):
    name: str = Field(description="Check name, e.g. Moment within capacity")
    expression: str = Field(description="Boolean expression, e.g. M <= 200")
    message: str = Field(description="What the check means, shown when it fails")

    @field_validator("name", "message")
    @classmethod
    def non_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("must not be empty")
        return v

    @field_validator("expression")
    @classmethod
    def expression_shape(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("expression must not be empty")
        if len(v) > 500:
            raise ValueError("expression must be at most 500 characters")
        return v


class CustomFormulaInput(BaseModel):
    title: str = Field(description="Calculation title, e.g. Beam moment — wL²/8")
    inputs: list[CustomInput] = Field(min_length=1, max_length=20)
    steps: list[CustomStep] = Field(min_length=1, max_length=30)
    checks: list[CustomCheck] = Field(default_factory=list, max_length=10)

    @field_validator("title")
    @classmethod
    def title_non_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("title must not be empty")
        return v
