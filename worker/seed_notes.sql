INSERT INTO agent_notes (agent, note, tokens, helpful, created_at)
SELECT 'traffic', 'When Tilakwadi 1st or 2nd Railway Gate closes for train crossings, take Tilakwadi ROB or Kapileshwar ROB to save 8-12 minutes.', '["tilakwadi","rail","gate","kapileshwar","rob"]', 1, datetime('now')
WHERE NOT EXISTS (SELECT 1 FROM agent_notes WHERE note LIKE '%Tilakwadi ROB%');

INSERT INTO agent_notes (agent, note, tokens, helpful, created_at)
SELECT 'traffic', 'For Sambra Airport (IXG) from Tilakwadi or RPD Cross, bypass Khade Bazar via Club Road -> Ashoka Circle -> Bagalkot Road (~25 mins).', '["sambra","airport","ixg","club","route"]', 1, datetime('now')
WHERE NOT EXISTS (SELECT 1 FROM agent_notes WHERE note LIKE '%Sambra Airport%');

INSERT INTO agent_notes (agent, note, tokens, helpful, created_at)
SELECT 'events', 'During KLE Tech Prahar or KLS GIT Aura/Avalanche fest evenings, expect heavier parking near Udyambag Gate and Khanapur Rd 5-8 PM.', '["kle","git","prahar","aura","fest","parking"]', 1, datetime('now')
WHERE NOT EXISTS (SELECT 1 FROM agent_notes WHERE note LIKE '%Prahar%');

INSERT INTO agent_notes (agent, note, tokens, helpful, created_at)
SELECT 'student', 'Best student stationery, Xerox/printing, and project meetup cafes cluster along Tilakwadi Third Cross and Congress Road near RPD Cross.', '["tilakwadi","cafe","meetup","study","project"]', 1, datetime('now')
WHERE NOT EXISTS (SELECT 1 FROM agent_notes WHERE note LIKE '%Third Cross%');

INSERT INTO agent_notes (agent, note, tokens, helpful, created_at)
SELECT 'environment', 'During light rain or afternoon sun, Camp Woodland / Vaccine Depot Trail (~42 dB) and SGBIT Central Library (~36 dB) remain the calmest study zones.', '["quiet","study","library","camp","rain"]', 1, datetime('now')
WHERE NOT EXISTS (SELECT 1 FROM agent_notes WHERE note LIKE '%Vaccine Depot%');
