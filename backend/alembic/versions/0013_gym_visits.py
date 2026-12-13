"""add smart fit gym visits and per-person gym/bathroom ratings

Revision ID: 0013_gym_visits
Revises: 0012_hotel_amenity_ratings

Purely additive: three new tables (gym_visits, gym_ratings,
gym_bathroom_ratings). Nothing existing is touched -- places, users, spots,
hotels, media and sessions are unaffected. Fully reversible.
"""
from alembic import op
import sqlalchemy as sa

revision = '0013_gym_visits'
down_revision = '0012_hotel_amenity_ratings'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table('gym_visits',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('name', sa.String(length=200), nullable=False),
        sa.Column('visit_date', sa.Date(), nullable=False),
        sa.Column('location', sa.String(length=300), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('image_path', sa.String(length=500), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.func.now()))
    op.create_index('ix_gym_visits_name', 'gym_visits', ['name'])

    op.create_table('gym_ratings',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('gym_visit_id', sa.Integer(), sa.ForeignKey('gym_visits.id'), nullable=False),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=False),
        sa.Column('score', sa.Float(), nullable=False),
        sa.Column('opinion', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.func.now()),
        sa.UniqueConstraint('gym_visit_id', 'user_id', name='uq_gym_rating_visit_user'))

    op.create_table('gym_bathroom_ratings',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('gym_visit_id', sa.Integer(), sa.ForeignKey('gym_visits.id'), nullable=False),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=False),
        sa.Column('score', sa.Float(), nullable=False),
        sa.Column('created_at', sa.DateTime(), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.func.now()),
        sa.UniqueConstraint('gym_visit_id', 'user_id', name='uq_gym_bathroom_rating_visit_user'))


def downgrade():
    op.drop_table('gym_bathroom_ratings')
    op.drop_table('gym_ratings')
    op.drop_index('ix_gym_visits_name', table_name='gym_visits')
    op.drop_table('gym_visits')
