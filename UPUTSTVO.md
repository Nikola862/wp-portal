1. Na supabase.com napravite projekat.
2. SQL Editor: nalepite ceo `schema.sql` i pokrenite.
3. U `config.js` upišite URL i anon ključ.
4. Authentication → URL Configuration: dodajte adresu portala (i admin.html).
5. Postavite folder na hosting, npr. portal.wp-studio.rs.
6. Registrujte svoj nalog na index.html, pa u SQL Editoru:
   `update profiles set is_admin=true where email='info@wp-studio.rs';`
7. Admin panel je na /admin.html. Probajte i sa test klijentom.
