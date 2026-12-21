from django.urls import path
from . import views

urlpatterns = [
    path('products/', views.product_list, name='product_list'),
    path('cart/', views.cart_list, name='cart_list'),
    path('cart/<int:cart_id>/', views.remove_cart_item, name='remove_cart_item'),
    path('orders/place/', views.place_order, name='place_order'),
    path('orders/', views.order_history, name='order_history'),
    path('products/<int:product_id>/', views.product_detail, name='product_detail'),
    path( 'orders/<int:order_id>/cancel/',views.cancel_order, name='cancel_order'),
]