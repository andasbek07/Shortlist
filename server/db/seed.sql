-- Public practice account for the local database only. The stored value is bcrypt.
-- ON CONFLICT + RETURNING makes the whole seed a no-op on subsequent starts.
WITH demo AS (
  INSERT INTO users(name, email, password_hash)
  VALUES ('Alex Kim', 'demo@shortlist.test', '$2b$10$SiwyKyc28DJ4epKwAtM0QuM79grzTsJH.LgxmJJiDvTNdlMSS9kBu')
  ON CONFLICT (email) DO NOTHING
  RETURNING id
)
INSERT INTO applications(user_id, company, role, location, stage, next_step, due_date, notes, updated_at)
SELECT demo.id, s.company, s.role, s.city, s.stage, s.action, CURRENT_DATE + s.days,
       s.notes, now() - s.age * interval '1 hour'
FROM demo CROSS JOIN (VALUES
  ('Kolesa Group', 'Data Analyst Intern', 'Almaty', 'Interview', 'Technical interview', 1, 'Review JOINs and prepare a short explanation of the dashboard project.', 1),
  ('Kaspi.kz', 'Backend Intern', 'Almaty', 'Applied', 'Follow up by email', 3, 'Applied with a Node.js portfolio.', 2),
  ('inDrive', 'Product Analyst Intern', 'Remote', 'Offer', 'Reply to offer', 2, 'Ask about the start date and mentoring.', 3),
  ('Air Astana', 'BI Intern', 'Almaty', 'Saved', 'Submit application', 5, 'Attach the SQL case study.', 4),
  ('Halyk Bank', 'Software Engineer Intern', 'Astana', 'Applied', 'Check portal', 7, 'Summer internship programme.', 5),
  ('Chocofamily', 'Frontend Intern', 'Almaty', 'Interview', 'Portfolio review', 4, 'Prepare a two-minute React demo.', 6),
  ('JetBrains', 'ML Research Intern', 'Remote', 'Saved', 'Update CV', 0, 'Include the recommendation system project.', 7),
  ('Freedom', 'Data Engineer Intern', 'Almaty', 'Applied', '', NULL, 'Waiting for a response.', 8),
  ('Yandex', 'QA Intern', 'Remote', 'Closed', '', NULL, 'Position filled.', 9),
  ('Arbuz', 'Analytics Intern', 'Almaty', 'Applied', 'Follow up', 9, '', 10)
) AS s(company, role, city, stage, action, days, notes, age);
