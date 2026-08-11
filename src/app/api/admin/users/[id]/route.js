import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { getSessionUser, hashPassword } from '@/lib/auth';

export const dynamic = 'force-dynamic';


export async function PATCH(request, { params }) {
  try {
    const session = await getSessionUser(request);
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();
    const { id } = await params;
    const body = await request.json();
    const { name, email, phone, password, isActive } = body;

    if (password !== undefined && (typeof password !== 'string' || password.length < 6)) {
      return NextResponse.json(
        { error: 'Password minimal 6 karakter' },
        { status: 400 }
      );
    }

    const updateData = {};
    if (name) updateData.name = name;
    if (email) {
      const duplicate = await User.findOne({ email, _id: { $ne: id } });
      if (duplicate) {
        return NextResponse.json({ error: 'Email sudah terdaftar' }, { status: 400 });
      }
      updateData.email = email;
    }
    if (phone) updateData.phone = phone;
    if (typeof isActive === 'boolean') updateData.isActive = isActive;
    if (password) updateData.password = await hashPassword(password);

    const user = await User.findByIdAndUpdate(id, updateData, {
      new: true,
    }).select('-password');

    return NextResponse.json({
      message: 'User berhasil diupdate',
      user,
    });
  } catch (error) {
    console.error('Update user error:', error);
    return NextResponse.json(
      { error: 'Terjadi kesalahan server' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const session = await getSessionUser(request);
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();
    const { id } = await params;
    await User.findByIdAndDelete(id);

    return NextResponse.json({
      message: 'User berhasil dihapus',
    });
  } catch (error) {
    console.error('Delete user error:', error);
    return NextResponse.json(
      { error: 'Terjadi kesalahan server' },
      { status: 500 }
    );
  }
}
