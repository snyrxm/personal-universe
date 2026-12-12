import fs from 'node:fs/promises';
const topics=JSON.parse(await fs.readFile(new URL('../../content/topics.json',import.meta.url)));
const relations=JSON.parse(await fs.readFile(new URL('../../content/relations.json',import.meta.url)));
if(topics.length!==260) throw new Error(`Expected 260 topics; found ${topics.length}`);
const esc=s=>`'${String(s??'').replaceAll("'","''")}'`;
const now='1970-01-01T00:00:00.000Z';
const sql=["PRAGMA foreign_keys=ON;",'BEGIN;'];
for(const t of topics) sql.push(`INSERT INTO topics(id,title,domain,description,parent_id,created_at,updated_at) VALUES(${[t.id,t.title,t.category,t.description,t.parent,now,now].map(esc).join(',')}) ON CONFLICT(id) DO UPDATE SET title=excluded.title,domain=excluded.domain,description=excluded.description,parent_id=excluded.parent_id,revision=topics.revision+CASE WHEN topics.title<>excluded.title OR topics.domain<>excluded.domain OR topics.description<>excluded.description OR topics.parent_id IS NOT excluded.parent_id THEN 1 ELSE 0 END;`);
for(const e of relations) {const id=`seed:${e.from}:${e.to}:${e.type}`;sql.push(`INSERT INTO topic_relations(id,from_topic_id,to_topic_id,kind,created_at) VALUES(${[id,e.from,e.to,e.type,now].map(esc).join(',')}) ON CONFLICT(from_topic_id,to_topic_id,kind) DO NOTHING;`)}
sql.push(`INSERT INTO schema_meta(key,value) VALUES('canonical_seed_version','1') ON CONFLICT(key) DO UPDATE SET value=excluded.value;`,'COMMIT;');
process.stdout.write(sql.join('\n')+'\n');
