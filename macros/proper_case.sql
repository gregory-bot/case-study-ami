{# 'fEMALE ' -> 'Female'. DuckDB has no initcap(). #}
{% macro proper_case(expr) -%}
    (upper(left(trim({{ expr }}), 1)) || lower(substr(trim({{ expr }}), 2)))
{%- endmacro %}
