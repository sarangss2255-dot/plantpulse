import sqlalchemy as sa


def test_database_connection(test_engine):
    with test_engine.connect() as conn:
        assert conn.execute(sa.text("SELECT 1")).scalar() == 1
