"""Run with python3 scripts/test_records.py. Tests operate on temporary copies."""
import contextlib,io,json,shutil,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
import content,sync

class RecordTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name);shutil.copytree(content.ROOT,self.root/'content')
        self.enterContext(patch.object(content,'ROOT',self.root/'content'))
        self.enterContext(patch.object(sync,'ROOT',self.root))
    def test_failed_refresh_keeps_last_good_records(self):
        p=content.ROOT/'codeforces.json';old=json.loads(p.read_text())
        def fail():raise ValueError('temporary rate limit')
        with contextlib.redirect_stdout(io.StringIO()):sync.sync('codeforces',fail)
        new=json.loads(p.read_text())
        for k in ['events','solved','syncedAt','rating']:self.assertEqual(new[k],old[k])
        self.assertEqual(new['error'],'temporary rate limit')
    def test_multiple_accepts_tags_and_retries(self):
        sub={'problem':{'index':'A','contestId':112,'name':'Test fixture','tags':['dp','graphs']},'verdict':'OK','creationTimeSeconds':1}
        data={'user.info':[{'registrationTimeSeconds':0}],'user.rating':[],'user.status':[sub|{'id':2},sub|{'id':1},sub|{'id':2}]}
        with patch.object(sync,'api',side_effect=lambda method,**args:data[method]):s=sync.codeforces()
        self.assertEqual((s['submissions'],s['solved']),(2,1))
        self.assertEqual([e['firstSolve'] for e in s['events']],[True,False])
        self.assertEqual(s['events'][0]['topics'],['dynamic-programming','graph-algorithms'])
    def test_bad_reference(self):
        p=content.ROOT/'relations.json';p.write_text(json.dumps([{'from':'missing','to':'python','type':'related concept'}]))
        with self.assertRaises(ValueError):content.check()
    def test_manual_aggregate_without_events(self):
        s={'source':'https://leetcode.com/u/snyrxm/','handle':'snyrxm','events':[],'solved':2,'syncedAt':'2026-01-01T00:00:00Z','difficulty':{'Easy':1,'Medium':1,'Hard':0}}
        content.check(s,'leetcode');s['solved']=3
        with self.assertRaises(ValueError):content.check(s,'leetcode')
if __name__=='__main__':unittest.main()
