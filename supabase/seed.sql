-- Datos de ejemplo (opcional). Ejecutar DESPUÉS de crear tu hogar desde la app.
-- Carga categorías ya existentes + los gastos del Excel en el mes actual.
-- También puedes hacerlo con el botón "Cargar datos de ejemplo" en Ajustes.
select public.seed_example_data(id) from public.households order by created_at desc limit 1;
