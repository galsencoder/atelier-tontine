"""Vos tests. Pour les lancer : python3 -m unittest discover -s tontine"""

import unittest

from calculs import penalite


class TestPenalite(unittest.TestCase):
    def test_un_jour_de_retard(self):
        self.assertEqual(penalite(1), 0)


if __name__ == "__main__":
    unittest.main()
